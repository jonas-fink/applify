import { publicOrigin } from '@/app/lib/public-origin';

export const dynamic = 'force-dynamic';

const cors = {
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'public, max-age=300',
};

export function GET(request: Request) {
    const origin = publicOrigin(request.headers);
    return Response.json(
        {
            issuer: origin,
            authorization_endpoint: `${origin}/oauth/authorize`,
            token_endpoint: `${origin}/api/oauth/token`,
            response_types_supported: ['code'],
            grant_types_supported: ['authorization_code', 'refresh_token'],
            code_challenge_methods_supported: ['S256'],
            token_endpoint_auth_methods_supported: ['none'],
            client_id_metadata_document_supported: true,
            authorization_response_iss_parameter_supported: true,
            scopes_supported: ['tasks:read', 'tasks:write'],
        },
        { headers: cors },
    );
}

export function OPTIONS() {
    return new Response(null, {
        headers: {
            ...cors,
            'Access-Control-Allow-Methods': 'GET, OPTIONS',
        },
    });
}
