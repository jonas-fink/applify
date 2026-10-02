'use server';

import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { publicOrigin } from './public-origin';
import {
    authorizationRedirect,
    clientAllowsRedirect,
    issueAuthorizationCode,
    loadOAuthClient,
    readOAuthRequest,
} from './oauth';

export const approveOAuth = async (formData: FormData) => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) redirect('/');

    const params = new URLSearchParams();
    for (const [key, value] of formData.entries()) {
        if (typeof value === 'string') params.set(key, value);
    }
    const parsed = readOAuthRequest(params);
    if ('error' in parsed) redirect('/');

    const client = await loadOAuthClient(parsed.request.clientId);
    if (!client || !clientAllowsRedirect(client, parsed.request)) redirect('/');

    const code = await issueAuthorizationCode(userId, parsed.request);
    const iss = publicOrigin(await headers());
    redirect(
        authorizationRedirect(parsed.request.redirectUri, iss, {
            code,
            state: parsed.request.state,
        }).toString(),
    );
};

export const denyOAuth = async (formData: FormData) => {
    const params = new URLSearchParams();
    for (const [key, value] of formData.entries()) {
        if (typeof value === 'string') params.set(key, value);
    }
    const parsed = readOAuthRequest(params);
    if ('error' in parsed) redirect('/');
    const client = await loadOAuthClient(parsed.request.clientId);
    if (!client || !clientAllowsRedirect(client, parsed.request)) redirect('/');
    const iss = publicOrigin(await headers());
    redirect(
        authorizationRedirect(parsed.request.redirectUri, iss, {
            error: 'access_denied',
            state: parsed.request.state,
        }).toString(),
    );
};
