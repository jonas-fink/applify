'use client';

import Link from 'next/link';
import clsx from 'clsx';
import { useState } from 'react';
import { Clock } from 'lucide-react';
import type { Project } from '@/app/lib/definitions';
import { formatDue, isoInDays } from '@/app/ui/due';

const RANGES = [
    { value: 'overdue', label: 'Overdue', days: 0 },
    { value: '7', label: 'Next 7 days', days: 7 },
    { value: '30', label: 'Next 30 days', days: 30 },
    { value: 'all', label: 'All with a due date', days: Infinity },
] as const;

type Range = (typeof RANGES)[number]['value'];

type Item = {
    key: string;
    href: string;
    title: string;
    context: string;
    due: NonNullable<ReturnType<typeof formatDue>>;
};

export function DueSoon({ projects }: { projects: Project[] }) {
    const [range, setRange] = useState<Range>('7');
    const { days } = RANGES.find((option) => option.value === range)!;
    const limit = Number.isFinite(days) ? isoInDays(days) : null;

    const items: Item[] = [];
    for (const project of projects) {
        const href = `/dashboard/projects/${project.id}`;
        const projectDue = formatDue(project.due);
        if (projectDue && project.status !== 'done') {
            items.push({
                key: project.id,
                href,
                title: project.title,
                context: 'Project',
                due: projectDue,
            });
        }
        for (const task of project.tasks) {
            const due = formatDue(task.due);
            if (!due || task.status === 'done' || task.status === 'archived') {
                continue;
            }
            items.push({
                key: task.id,
                href,
                title: task.title,
                context: project.title,
                due,
            });
        }
    }

    const shown = items
        .filter((item) =>
            range === 'overdue'
                ? item.due.overdue
                : limit === null || item.due.iso <= limit,
        )
        .sort((a, b) => a.due.iso.localeCompare(b.due.iso));

    return (
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold tracking-tight">
                    Due soon
                </h2>
                <select
                    value={range}
                    onChange={(event) => setRange(event.target.value as Range)}
                    aria-label="Due date range"
                    className="h-8 rounded-lg border border-border bg-card px-2.5 text-sm outline-none transition-colors focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20"
                >
                    {RANGES.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </div>

            {shown.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                    Nothing due in this range.
                </p>
            ) : (
                <ul className="divide-y divide-sidebar-border">
                    {shown.map((item) => (
                        <li key={item.key}>
                            <Link
                                href={item.href}
                                className="flex items-center justify-between gap-3 py-2.5 hover:text-primary"
                            >
                                <span className="min-w-0">
                                    <span className="block truncate text-sm font-medium">
                                        {item.title}
                                    </span>
                                    <span className="block truncate text-xs text-muted-foreground">
                                        {item.context}
                                    </span>
                                </span>
                                <span
                                    className={clsx(
                                        'flex shrink-0 items-center gap-1 font-mono text-[0.71875rem]',
                                        item.due.overdue
                                            ? 'text-destructive'
                                            : 'text-muted-foreground',
                                    )}
                                >
                                    {item.due.overdue && (
                                        <Clock className="size-3" />
                                    )}
                                    {item.due.label}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
