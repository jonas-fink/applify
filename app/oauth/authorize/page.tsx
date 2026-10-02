import { auth } from '@/auth';
import { AuthShell } from '@/app/ui/auth-shell';
import { Button } from '@/app/ui/button';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { publicOrigin } from '@/app/lib/public-origin';
import {
    clientAllowsRedirect,
    loadOAuthClient,
    readOAuthRequest,
} from '@/app/lib/oauth';
import { approveOAuth, denyOAuth } from '@/app/lib/oauth.actions';

export const metadata = {
    title: 'Connect an agent',
};

export default async function Page({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const raw = await searchParams;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(raw)) {
        if (typeof value === 'string') params.set(key, value);
    }

    const parsed = readOAuthRequest(params);
    if ('error' in parsed) return <OAuthError message={parsed.error} />;

    const client = await loadOAuthClient(parsed.request.clientId).catch(() => null);
    if (!client || !clientAllowsRedirect(client, parsed.request)) {
        return (
            <OAuthError message="The agent did not present a client Amplify recognizes." />
        );
    }

    const session = await auth();
    if (!session?.user?.id) {
        const next = `/oauth/authorize?${params.toString()}`;
        redirect(`/?callbackUrl=${encodeURIComponent(next)}`);
    }

    const iss = publicOrigin(await headers());
    const fields = [
        ['client_id', parsed.request.clientId],
        ['redirect_uri', parsed.request.redirectUri],
        ['response_type', 'code'],
        ['code_challenge', parsed.request.codeChallenge],
        ['code_challenge_method', 'S256'],
        ['state', parsed.request.state ?? ''],
        ['resource', parsed.request.resource ?? `${iss}/api/mcp`],
    ] as const;

    return (
        <AuthShell
            headline={
                <>
                    Connect
                    <br />
                    {client.name}.
                </>
            }
            lede={`${client.name} will be able to list your boards and create tasks and subtasks, as you.`}
            aside={
                <p className="text-sm text-muted-foreground">
                    You can revoke the grant later from Agents.
                </p>
            }
        >
            <h1 className="text-[1.75rem] font-semibold tracking-tight">
                Allow {client.name}?
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
                It can see the boards you belong to and add tasks or checklist
                items. It cannot delete them.
            </p>
            <div className="mt-8 flex gap-3">
                <form action={approveOAuth}>
                    {fields.map(([name, value]) => (
                        <input key={name} type="hidden" name={name} value={value} />
                    ))}
                    <Button type="submit">Allow</Button>
                </form>
                <form action={denyOAuth}>
                    {fields.map(([name, value]) => (
                        <input key={`deny-${name}`} type="hidden" name={name} value={value} />
                    ))}
                    <Button type="submit" variant="outline">
                        Deny
                    </Button>
                </form>
            </div>
        </AuthShell>
    );
}

function OAuthError({ message }: { message: string }) {
    return (
        <AuthShell
            headline={
                <>
                    Could not
                    <br />
                    connect.
                </>
            }
            lede="The agent did not send a sign-in request Amplify can accept."
            aside={<p className="text-sm text-muted-foreground">{message}</p>}
        >
            <h1 className="text-[1.75rem] font-semibold tracking-tight">
                Sign-in stopped
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">{message}</p>
        </AuthShell>
    );
}
