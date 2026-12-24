import { randomBytes } from 'node:crypto';
import { hashInviteToken } from './invite-token';
import { sql } from './data';

export type AgentKey = {
    id: string;
    name: string;
    created_at: Date | string;
    last_used_at: Date | string | null;
};

const KEY_LIMIT = 10;

export const createAgentToken = () =>
    `dkt_${randomBytes(32).toString('base64url')}`;

export const countAgentKeys = async (userId: string) => {
    const [row] = await sql<{ count: number }[]>`
        SELECT count(*)::int AS count FROM api_keys WHERE user_id = ${userId}
    `;
    return row?.count ?? 0;
};

export const agentKeyLimit = KEY_LIMIT;

export const listAgentKeys = (userId: string) =>
    sql<AgentKey[]>`
        SELECT id, name, created_at, last_used_at
        FROM api_keys
        WHERE user_id = ${userId}
        ORDER BY created_at DESC
    `;

export const saveAgentKey = async (
    userId: string,
    name: string,
    token: string,
) => {
    await sql`
        INSERT INTO api_keys (user_id, name, token_hash)
        VALUES (${userId}, ${name}, ${hashInviteToken(token)})
    `;
};

export const revokeAgentKey = async (userId: string, keyId: string) => {
    const result = await sql`
        DELETE FROM api_keys WHERE id = ${keyId} AND user_id = ${userId}
    `;
    return result.count > 0;
};

export const authenticateAgentToken = async (token: string) => {
    const validPrefix = token.startsWith('dkt_') || token.startsWith('apl_');
    if (!validPrefix || token.length > 200) return null;
    const [row] = await sql<{ id: string; user_id: string }[]>`
        SELECT id, user_id FROM api_keys
        WHERE token_hash = ${hashInviteToken(token)}
          AND (expires_at IS NULL OR expires_at > now())
    `;
    if (!row) return null;
    await sql`UPDATE api_keys SET last_used_at = now() WHERE id = ${row.id}`;
    return { userId: row.user_id, keyId: row.id };
};
