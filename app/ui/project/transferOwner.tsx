'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/app/ui/button';
import { transferOwnership } from '@/app/lib/member.actions';

export function TransferOwner({
    projectId,
    memberId,
    name,
}: {
    projectId: string;
    memberId: string;
    name: string;
}) {
    const [message, setMessage] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    return (
        <div className="flex flex-col items-end gap-1">
            <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() => {
                    if (!confirm(`Make ${name} the owner? You will become a member.`)) return;
                    setMessage(null);
                    startTransition(async () => {
                        const result = await transferOwnership(projectId, memberId);
                        setMessage(result.message ?? null);
                    });
                }}
            >
                {pending ? 'Transferring…' : 'Make owner'}
            </Button>
            {message && (
                <p className="text-xs text-destructive">{message}</p>
            )}
        </div>
    );
}
