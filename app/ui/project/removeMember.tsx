'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/app/ui/button';
import { removeMember } from '@/app/lib/member.actions';

export function RemoveMember({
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
                variant="destructive"
                disabled={pending}
                onClick={() => {
                    if (!confirm(`Remove ${name} from this project?`)) return;
                    setMessage(null);
                    startTransition(async () => {
                        const result = await removeMember(projectId, memberId);
                        setMessage(result.message ?? null);
                    });
                }}
            >
                {pending ? 'Removing…' : 'Remove'}
            </Button>
            {message && (
                <p className="text-xs text-destructive">{message}</p>
            )}
        </div>
    );
}
