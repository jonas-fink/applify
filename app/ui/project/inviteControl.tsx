'use client';

import { useState, useTransition } from 'react';
import { UserPlus } from 'lucide-react';
import { Button } from '@/app/ui/button';
import { createInvite, inviteByEmail, revokeInvite } from '@/app/lib/invite.actions';

const formatWhen = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });

export function InviteControl({
    projectId,
    expiresAt,
}: {
    projectId: string;
    expiresAt: string | null;
}) {
    const [open, setOpen] = useState(false);
    const [link, setLink] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [hidden, setHidden] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const [email, setEmail] = useState('');
    const [sentTo, setSentTo] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const showActive = !hidden && Boolean(expiresAt || link);

    const onCreate = () => {
        setMessage(null);
        setCopied(false);
        startTransition(async () => {
            const result = await createInvite(projectId);
            if (!result.token) {
                setMessage(result.message ?? 'Could not create an invite link.');
                return;
            }
            const url = `${window.location.origin}/invite/${result.token}`;
            setLink(url);
            setHidden(false);
            try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
            } catch {
                setCopied(false);
            }
        });
    };

    const onRevoke = () => {
        setMessage(null);
        startTransition(async () => {
            const result = await revokeInvite(projectId);
            if (result.message) {
                setMessage(result.message);
                return;
            }
            setLink(null);
            setCopied(false);
            setHidden(true);
        });
    };

    const onInviteEmail = () => {
        setMessage(null);
        setSentTo(null);
        startTransition(async () => {
            const result = await inviteByEmail(projectId, email);
            if (result.message) {
                setMessage(result.message);
                return;
            }
            setSentTo(email.trim());
            setEmail('');
        });
    };

    const onCopy = () => {
        if (!link) return;
        startTransition(async () => {
            try {
                await navigator.clipboard.writeText(link);
                setCopied(true);
            } catch {
                setCopied(false);
                setMessage('Could not copy. Select the link and copy it.');
            }
        });
    };

    return (
        <div className="relative">
            <Button
                type="button"
                variant="outline"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
            >
                <UserPlus data-icon="inline-start" />
                Invite
            </Button>
            {open && (
                <div className="fixed inset-x-4 z-30 mt-2 w-auto rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:w-80">
                    <form
                        className="space-y-2 border-b border-border pb-4"
                        onSubmit={(event) => {
                            event.preventDefault();
                            onInviteEmail();
                        }}
                    >
                        <label className="block text-sm text-muted-foreground">
                            Invite someone with an Amplify account. They accept
                            from their notifications.
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                placeholder="name@example.com"
                                className="mt-2 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground"
                            />
                        </label>
                        <Button type="submit" size="sm" disabled={pending || !email.trim()}>
                            Send invite
                        </Button>
                        {sentTo && (
                            <p className="text-sm text-muted-foreground">
                                Invite sent to {sentTo}.
                            </p>
                        )}
                    </form>
                    <p className="mt-4 text-sm text-muted-foreground">
                        Anyone with the link can join this project for 7 days.
                        Creating a new link replaces the previous one.
                    </p>
                    {showActive && !link && expiresAt && (
                        <p className="mt-3 text-sm">
                            A link is active until {formatWhen(expiresAt)}.
                            Create a new one to copy it.
                        </p>
                    )}
                    {link && (
                        <div className="mt-3 space-y-2">
                            <input
                                readOnly
                                value={link}
                                aria-label="Invite link"
                                className="w-full rounded-lg border border-border bg-card px-3 py-2 font-mono text-xs text-muted-foreground"
                                onFocus={(event) => event.currentTarget.select()}
                            />
                            <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={onCopy}
                                disabled={pending}
                            >
                                {copied ? 'Copied' : 'Copy link'}
                            </Button>
                        </div>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                        <Button type="button" size="sm" onClick={onCreate} disabled={pending}>
                            {pending ? 'Working…' : 'Create invite link'}
                        </Button>
                        {showActive && (
                            <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                onClick={onRevoke}
                                disabled={pending}
                            >
                                Revoke
                            </Button>
                        )}
                    </div>
                    {message && (
                        <p className="mt-3 text-sm text-destructive">{message}</p>
                    )}
                </div>
            )}
        </div>
    );
}
