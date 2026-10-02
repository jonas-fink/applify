'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/app/ui/button';
import { fieldClass } from '@/app/ui/due';
import {
    createAgentKey,
    revokeAgentKey,
    type AgentKeyState,
} from '@/app/lib/agent.actions';

type KeyRow = {
    id: string;
    name: string;
    created: string;
    lastUsed: string;
};

export function AgentAccess({
    keys,
    mcpUrl,
    chatgptReady,
    loadError,
}: {
    keys: KeyRow[];
    mcpUrl: string;
    chatgptReady: boolean;
    loadError?: string | null;
}) {
    const [state, formAction, pending] = useActionState<AgentKeyState, FormData>(
        createAgentKey,
        {},
    );
    const liveToken =
        state.token && keys.some((key) => key.name === state.name)
            ? state.token
            : undefined;

    return (
        <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-4">
                <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <label className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span className="text-[0.8125rem] font-medium">
                            Key name
                        </span>
                        <input
                            name="name"
                            required
                            maxLength={80}
                            placeholder="Claude on this Mac"
                            className={fieldClass}
                        />
                    </label>
                    <Button type="submit" disabled={pending}>
                        {pending ? 'Creating…' : 'Create key'}
                    </Button>
                </form>
                {loadError && (
                    <p className="text-sm text-destructive">{loadError}</p>
                )}
                {state.message && (
                    <p className="text-sm text-destructive">{state.message}</p>
                )}
                {liveToken && (
                    <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
                        <p className="text-sm">
                            Copy <span className="font-medium">{state.name}</span>{' '}
                            now. Amplify stores only a hash of the key, so this
                            is the only time it is shown.
                        </p>
                        <CopyBlock label="Agent key" text={liveToken} />
                    </div>
                )}
                {keys.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        No keys yet. A key acts as you, on the boards you can
                        already open.
                    </p>
                ) : (
                    <ul className="divide-y divide-border rounded-xl border border-border">
                        {keys.map((key) => (
                            <li
                                key={key.id}
                                className="flex items-center gap-3 px-4 py-3"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="truncate text-sm font-medium">
                                        {key.name}
                                    </div>
                                    <div className="text-[0.75rem] text-muted-foreground">
                                        Created {key.created} · Last used{' '}
                                        {key.lastUsed}
                                    </div>
                                </div>
                                <form action={revokeAgentKey.bind(null, key.id)}>
                                    <Button
                                        type="submit"
                                        variant="destructive"
                                        size="sm"
                                    >
                                        Revoke
                                    </Button>
                                </form>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section className="flex flex-col gap-4">
                <div>
                    <h2 className="text-base font-semibold">Connect an agent</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Point the client at {mcpUrl} and send the key as a
                        bearer token. Claude and Cursor use the key directly.
                        ChatGPT signs in with OAuth instead, then can list
                        your boards and create tasks or subtasks when you ask.
                    </p>
                </div>
                <CopyBlock
                    label="Cursor (~/.cursor/mcp.json)"
                    text={cursorConfig(mcpUrl, liveToken)}
                />
                <CopyBlock
                    label="Claude Desktop (claude_desktop_config.json)"
                    text={claudeConfig(mcpUrl, liveToken)}
                />
                <ChatGptSteps url={mcpUrl} ready={chatgptReady} />
            </section>
        </div>
    );
}

function cursorConfig(url: string, token?: string) {
    return JSON.stringify(
        {
            mcpServers: {
                applify: {
                    url,
                    headers: {
                        Authorization: `Bearer ${token ?? 'apl_...'}`,
                    },
                },
            },
        },
        null,
        2,
    );
}

function claudeConfig(url: string, token?: string) {
    return JSON.stringify(
        {
            mcpServers: {
                applify: {
                    command: 'npx',
                    args: [
                        '-y',
                        'mcp-remote',
                        url,
                        '--header',
                        `Authorization: Bearer ${token ?? 'apl_...'}`,
                    ],
                },
            },
        },
        null,
        2,
    );
}

function ChatGptSteps({ url, ready }: { url: string; ready: boolean }) {
    return (
        <div className="flex flex-col gap-2">
            <span className="text-[0.8125rem] font-medium">
                ChatGPT (web, paid plan)
            </span>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
                <li>Settings, then Security and login, then turn on Developer mode.</li>
                <li>Open Plugins, choose the plus button, and create an app.</li>
                <li>
                    MCP server URL: <span className="font-mono text-foreground">{url}</span>
                </li>
                <li>Authentication: OAuth. ChatGPT will ask you to sign in to Amplify.</li>
                <li>In a chat, choose Developer mode and select the Amplify app.</li>
            </ol>
            {!ready && (
                <p className="text-sm text-muted-foreground">
                    ChatGPT cannot reach this computer. Use the public https
                    address of the deployed app as the server URL.
                </p>
            )}
        </div>
    );
}

function CopyBlock({ label, text }: { label: string; text: string }) {
    const [copied, setCopied] = useState(false);

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
                <span className="text-[0.8125rem] font-medium">{label}</span>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                        await navigator.clipboard.writeText(text);
                        setCopied(true);
                    }}
                >
                    {copied ? 'Copied' : 'Copy'}
                </Button>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-border bg-card/60 p-3 font-mono text-[0.75rem] leading-relaxed">
                {text}
            </pre>
        </div>
    );
}
