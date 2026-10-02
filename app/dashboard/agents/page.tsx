import { listAgentKeys, type AgentKey } from '@/app/lib/api-keys';
import { chatgptCanReach, publicOrigin } from '@/app/lib/public-origin';
import { AgentAccess } from '@/app/ui/dashboard/agent-access';
import { auth } from '@/auth';
import type { Metadata } from 'next';
import { headers } from 'next/headers';

export const metadata: Metadata = {
    title: 'Agents',
};

const stamp = (value: Date | string | null) => {
    if (!value) return 'never';
    return new Date(value).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC',
    });
};

export default async function Page() {
    const session = await auth();
    let keys: AgentKey[] = [];
    let loadError: string | null = null;
    try {
        keys = await listAgentKeys(session!.user!.id!);
    } catch (error) {
        console.error(error);
        loadError =
            typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code === '42P01'
                ? 'The api_keys table is missing. Apply db/schema.sql in the Supabase SQL editor, then reload this page.'
                : 'Could not load agent keys.';
    }
    const origin = publicOrigin(await headers());

    return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 md:px-10 md:py-9">
            <div>
                <h1 className="text-[1.625rem] font-semibold tracking-tight">
                    Agents
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                    Give Claude, Cursor, or ChatGPT a way to create tasks and
                    subtasks on your boards when you ask.
                </p>
            </div>
            <AgentAccess
                mcpUrl={`${origin}/api/mcp`}
                chatgptReady={chatgptCanReach(origin)}
                loadError={loadError}
                keys={keys.map((key) => ({
                    id: key.id,
                    name: key.name,
                    created: stamp(key.created_at),
                    lastUsed: stamp(key.last_used_at),
                }))}
            />
        </div>
    );
}
