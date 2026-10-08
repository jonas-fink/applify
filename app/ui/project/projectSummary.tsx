'use client';

import { useState, useTransition } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/app/ui/button';
import type { TaskSummary } from '@/app/lib/summary';

type SummaryResponse = TaskSummary & {
    project: { id: string; title: string };
    narrative: string | null;
    narrativeError: string | null;
    error?: string;
};

export function ProjectSummary({ projectId }: { projectId: string }) {
    const [open, setOpen] = useState(false);
    const [data, setData] = useState<SummaryResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const load = () => {
        setError(null);
        startTransition(async () => {
            const response = await fetch(`/api/projects/${projectId}/summary`);
            const body = (await response.json()) as SummaryResponse;
            if (!response.ok) {
                setData(null);
                setError(body.error ?? 'Could not load the summary.');
                setOpen(true);
                return;
            }
            setData(body);
            setOpen(true);
        });
    };

    return (
        <div className="relative">
            <Button
                type="button"
                variant="outline"
                aria-expanded={open}
                onClick={() => {
                    if (open) {
                        setOpen(false);
                        return;
                    }
                    load();
                }}
            >
                <Sparkles data-icon="inline-start" />
                {pending ? 'Summarizing…' : 'Summary'}
            </Button>
            {open && (
                <div className="fixed inset-x-4 z-30 mt-2 max-h-[min(70vh,36rem)] w-auto overflow-y-auto rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:w-[36rem]">
                    {error && (
                        <p className="text-sm text-destructive">{error}</p>
                    )}
                    {data && (
                        <div className="space-y-3 text-sm">
                            {data.narrative ? (
                                <p className="whitespace-pre-wrap leading-relaxed">
                                    {data.narrative}
                                </p>
                            ) : (
                                <p className="text-muted-foreground">
                                    {data.narrativeError ??
                                        'No written summary yet.'}
                                </p>
                            )}
                            <p className="text-xs text-muted-foreground">
                                Open {data.current.split.open} · In progress{' '}
                                {data.current.split.inProgress} · Done{' '}
                                {data.current.split.done} · Archived{' '}
                                {data.current.split.archived}
                            </p>
                            {data.summary.overdueOpen.length > 0 && (
                                <p className="text-xs text-destructive">
                                    Overdue:{' '}
                                    {data.summary.overdueOpen
                                        .map((task) => task.title)
                                        .join(', ')}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
