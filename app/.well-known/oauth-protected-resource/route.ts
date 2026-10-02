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
            resource: `${origin}/api/mcp`,
            authorization_servers: [origin],
            scopes_supported: ['tasks:read', 'tasks:write'],
            bearer_methods_supported: ['header'],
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
