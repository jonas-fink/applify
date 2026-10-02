import {
    exchangeAuthorizationCode,
    exchangeRefreshToken,
} from '@/app/lib/oauth';

export const dynamic = 'force-dynamic';

const cors = {
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store',
};

export async function POST(request: Request) {
    const body = new URLSearchParams(await request.text());
    const grant = body.get('grant_type');
    const result =
        grant === 'authorization_code'
            ? await exchangeAuthorizationCode(body)
            : grant === 'refresh_token'
              ? await exchangeRefreshToken(body)
              : { error: 'unsupported_grant_type' as const };

    if ('error' in result) {
        return Response.json(result, { status: 400, headers: cors });
    }
    return Response.json(result, { headers: cors });
}
