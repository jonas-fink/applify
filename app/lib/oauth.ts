import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type postgres from 'postgres';
import { hashInviteToken } from './invite-token';
import { sql } from './data';
import { agentKeyLimit, countAgentKeys, createAgentToken } from './api-keys';

const SCOPES = 'tasks:read tasks:write';
const CODE_TTL_MS = 5 * 60 * 1000;
const ACCESS_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type OAuthRequest = {
    clientId: string;
    redirectUri: string;
    state: string | null;
    codeChallenge: string;
    resource: string | null;
    scope: string;
};

export type OAuthClient = {
    clientId: string;
    name: string;
    redirectUris: string[];
};

// Hosts whose client metadata documents we trust, with the name grants get.
const clientHosts: Record<string, string> = {
    'chatgpt.com': 'ChatGPT',
    'claude.ai': 'Claude',
};

const clientLabel = (clientId: string) =>
    clientHosts[new URL(clientId).hostname] ?? 'Agent';

const allowedClientUrl = (value: string) => {
    if (value.length > 300) return null;
    try {
        const url = new URL(value);
        if (url.protocol !== 'https:' || !Object.hasOwn(clientHosts, url.hostname)) {
            return null;
        }
        return url;
    } catch {
        return null;
    }
};

export const loadOAuthClient = async (
    clientId: string,
): Promise<OAuthClient | null> => {
    const url = allowedClientUrl(clientId);
    if (!url) return null;
    const response = await fetch(url, {
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
        headers: { accept: 'application/json' },
    });
    if (!response.ok) return null;
    const text = await response.text();
    if (text.length > 100_000) return null;
    const document = JSON.parse(text) as {
        client_name?: unknown;
        redirect_uris?: unknown;
    };
    if (!Array.isArray(document.redirect_uris)) return null;
    const redirectUris = document.redirect_uris.filter(
        (uri): uri is string =>
            typeof uri === 'string' && allowedClientUrl(uri) !== null,
    );
    if (redirectUris.length === 0) return null;
    return {
        clientId,
        name:
            typeof document.client_name === 'string'
                ? document.client_name.slice(0, 80)
                : clientLabel(clientId),
        redirectUris,
    };
};

export const readOAuthRequest = (
    params: URLSearchParams,
): { request: OAuthRequest } | { error: string } => {
    const clientId = params.get('client_id') ?? '';
    const redirectUri = params.get('redirect_uri') ?? '';
    const codeChallenge = params.get('code_challenge') ?? '';
    const method = params.get('code_challenge_method');
    const responseType = params.get('response_type');
    const state = params.get('state');
    const resource = params.get('resource');

    if (responseType !== 'code') {
        return { error: 'The client must use the authorization code flow.' };
    }
    if (method !== 'S256' || codeChallenge.length < 43 || codeChallenge.length > 128) {
        return { error: 'The client must send a PKCE S256 code challenge.' };
    }
    if (!allowedClientUrl(clientId) || !allowedClientUrl(redirectUri)) {
        return { error: 'This sign-in only accepts ChatGPT or Claude as the client.' };
    }
    if (state && state.length > 512) return { error: 'State is too long.' };
    if (resource && resource.length > 300) return { error: 'Resource is too long.' };

    return {
        request: {
            clientId,
            redirectUri,
            state,
            codeChallenge,
            resource,
            scope: SCOPES,
        },
    };
};

export const clientAllowsRedirect = (
    client: OAuthClient,
    request: OAuthRequest,
) =>
    client.clientId === request.clientId &&
    client.redirectUris.includes(request.redirectUri);

const pkce = (verifier: string) =>
    createHash('sha256').update(verifier).digest('base64url');

const matches = (left: string, right: string) => {
    const a = Buffer.from(left);
    const b = Buffer.from(right);
    return a.length === b.length && timingSafeEqual(a, b);
};

const grantName = async (
    tx: postgres.TransactionSql,
    userId: string,
    clientId: string,
) => {
    const label = clientLabel(clientId);
    for (let index = 1; index <= agentKeyLimit; index += 1) {
        const name = index === 1 ? label : `${label} ${index}`;
        const [row] = await tx`
            SELECT 1 FROM api_keys WHERE user_id = ${userId} AND name = ${name}
        `;
        if (!row) return name;
    }
    return null;
};

export const issueAuthorizationCode = async (
    userId: string,
    request: OAuthRequest,
) => {
    const code = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + CODE_TTL_MS);
    await sql`
        INSERT INTO oauth_codes (
            code_hash, user_id, client_id, redirect_uri, code_challenge, resource, scope, expires_at
        ) VALUES (
            ${hashInviteToken(code)},
            ${userId},
            ${request.clientId},
            ${request.redirectUri},
            ${request.codeChallenge},
            ${request.resource},
            ${request.scope},
            ${expiresAt}
        )
    `;
    return code;
};

const issuePair = async (
    tx: postgres.TransactionSql,
    userId: string,
    name: string,
    clientId: string,
    resource: string | null,
    scope: string,
) => {
    const accessToken = createAgentToken();
    const refreshToken = randomBytes(32).toString('base64url');
    const accessExpires = new Date(Date.now() + ACCESS_TTL_MS);
    const refreshExpires = new Date(Date.now() + REFRESH_TTL_MS);
    const [accessKey] = await tx<{ id: string }[]>`
        INSERT INTO api_keys (user_id, name, token_hash, expires_at)
        VALUES (${userId}, ${name}, ${hashInviteToken(accessToken)}, ${accessExpires})
        RETURNING id
    `;
    await tx`
        INSERT INTO oauth_refresh_tokens (
            token_hash, user_id, client_id, resource, scope, expires_at, access_key_id
        ) VALUES (
            ${hashInviteToken(refreshToken)},
            ${userId},
            ${clientId},
            ${resource},
            ${scope},
            ${refreshExpires},
            ${accessKey.id}
        )
    `;
    return {
        access_token: accessToken,
        token_type: 'Bearer' as const,
        expires_in: Math.floor(ACCESS_TTL_MS / 1000),
        refresh_token: refreshToken,
        scope,
    };
};

export const exchangeAuthorizationCode = async (body: URLSearchParams) => {
    const code = body.get('code') ?? '';
    const verifier = body.get('code_verifier') ?? '';
    const clientId = body.get('client_id') ?? '';
    const redirectUri = body.get('redirect_uri') ?? '';
    if (!code || verifier.length < 43 || verifier.length > 128) {
        return { error: 'invalid_grant' as const };
    }

    return sql.begin(async (tx) => {
        const [row] = await tx<
            {
                user_id: string;
                client_id: string;
                redirect_uri: string;
                code_challenge: string;
                resource: string | null;
                scope: string;
            }[]
        >`
            DELETE FROM oauth_codes
            WHERE code_hash = ${hashInviteToken(code)}
              AND expires_at > now()
            RETURNING user_id, client_id, redirect_uri, code_challenge, resource, scope
        `;
        if (!row) return { error: 'invalid_grant' as const };
        if (
            row.client_id !== clientId ||
            row.redirect_uri !== redirectUri ||
            !matches(pkce(verifier), row.code_challenge)
        ) {
            return { error: 'invalid_grant' as const };
        }
        if ((await countAgentKeys(row.user_id)) >= agentKeyLimit) {
            return { error: 'access_denied' as const };
        }
        const name = await grantName(tx, row.user_id, row.client_id);
        if (!name) return { error: 'access_denied' as const };
        return issuePair(
            tx,
            row.user_id,
            name,
            row.client_id,
            row.resource,
            row.scope,
        );
    });
};

export const exchangeRefreshToken = async (body: URLSearchParams) => {
    const refreshToken = body.get('refresh_token') ?? '';
    const clientId = body.get('client_id') ?? '';
    if (!refreshToken) return { error: 'invalid_grant' as const };

    return sql.begin(async (tx) => {
        const [row] = await tx<
            {
                user_id: string;
                client_id: string;
                resource: string | null;
                scope: string;
                access_key_id: string | null;
            }[]
        >`
            DELETE FROM oauth_refresh_tokens
            WHERE token_hash = ${hashInviteToken(refreshToken)}
              AND expires_at > now()
            RETURNING user_id, client_id, resource, scope, access_key_id
        `;
        if (!row || row.client_id !== clientId) {
            return { error: 'invalid_grant' as const };
        }
        if (row.access_key_id) {
            await tx`DELETE FROM api_keys WHERE id = ${row.access_key_id}`;
        }
        const name = await grantName(tx, row.user_id, row.client_id);
        if (!name) return { error: 'access_denied' as const };
        return issuePair(tx, row.user_id, name, row.client_id, row.resource, row.scope);
    });
};

export const authorizationRedirect = (
    redirectUri: string,
    iss: string,
    params: Record<string, string | null>,
) => {
    const url = new URL(redirectUri);
    url.searchParams.set('iss', iss);
    for (const [key, value] of Object.entries(params)) {
        if (value) url.searchParams.set(key, value);
    }
    return url;
};
