'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { Clock, Search } from 'lucide-react';
import type { Project } from '@/app/lib/definitions';
import { formatDue } from '@/app/ui/due';

const barColors = [
    'bg-primary',
    'bg-status-progress',
    'bg-status-done',
    'bg-chart-4',
];

function Initials({ name }: { name: string }) {
    const letters =
        name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? '')
            .join('') || '?';
    return (
        <span
            title={name}
            className="flex size-5.5 items-center justify-center rounded-full border-2 border-card bg-secondary text-[0.59375rem] font-semibold text-secondary-foreground"
        >
            {letters}
        </span>
    );
}

export function ProjectList({
    projects,
    toolbar,
}: {
    projects: Project[];
    toolbar?: ReactNode;
}) {
    const [query, setQuery] = useState('');
    const needle = query.trim().toLowerCase();
    const filtered = needle
        ? projects.filter((project) => {
              const title = project.title.toLowerCase();
              const description = (project.description ?? '').toLowerCase();
              return title.includes(needle) || description.includes(needle);
          })
        : projects;

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-center">
                <div className="relative w-full md:max-w-68">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-3.75 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        aria-label="Search projects"
                        placeholder="Search projects"
                        className="h-9.5 w-full rounded-lg border border-border bg-card pr-3 pl-8.5 text-[0.84375rem] outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20"
                    />
                </div>
                {toolbar}
            </div>

            {projects.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
                    No projects yet. Create one to open a board and invite your
                    team.
                </p>
            ) : filtered.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
                    No projects match that search.
                </p>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {filtered.map((project, index) => {
                        const visible = project.tasks.filter(
                            (task) => task.status !== 'archived',
                        );
                        const total = visible.length;
                        const done = visible.filter(
                            (task) => task.status === 'done',
                        ).length;
                        const percent = total
                            ? Math.round((done / total) * 100)
                            : 0;
                        const due = formatDue(project.due);
                        return (
                            <Link
                                key={project.id}
                                href={`/dashboard/projects/${project.id}`}
                                className="flex flex-col gap-3.5 rounded-xl border border-border bg-card p-4.5 transition-colors hover:border-primary/60"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <h2 className="text-base font-semibold tracking-tight">
                                        {project.title}
                                    </h2>
                                    <span
                                        className={clsx(
                                            'flex h-5 shrink-0 items-center rounded-md px-1.75 text-[0.6875rem] font-semibold',
                                            project.role === 'owner'
                                                ? 'bg-primary/15 text-primary'
                                                : 'bg-muted text-muted-foreground',
                                        )}
                                    >
                                        {project.role === 'owner'
                                            ? 'Owner'
                                            : 'Member'}
                                    </span>
                                </div>

                                <p className="line-clamp-2 min-h-9.5 text-[0.8125rem] leading-relaxed text-muted-foreground">
                                    {project.description}
                                </p>

                                <div>
                                    <div className="mb-1.75 flex items-baseline justify-between font-mono text-[0.71875rem]">
                                        <span className="text-muted-foreground">
                                            {total === 0
                                                ? 'No tasks'
                                                : `${done}/${total} done`}
                                        </span>
                                        {total > 0 && (
                                            <span className="text-muted-foreground">
                                                {percent}%
                                            </span>
                                        )}
                                    </div>
                                    <div className="h-1 overflow-hidden rounded-full bg-border">
                                        <div
                                            className={clsx(
                                                'h-full rounded-full',
                                                barColors[
                                                    index % barColors.length
                                                ],
                                            )}
                                            style={{ width: `${percent}%` }}
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center justify-between border-t border-sidebar-border pt-3">
                                    <div className="flex -space-x-1.75">
                                        {project.members
                                            .slice(0, 3)
                                            .map((member) => (
                                                <Initials
                                                    key={member.id}
                                                    name={member.name}
                                                />
                                            ))}
                                        {project.members.length > 3 && (
                                            <Initials
                                                name={`+${project.members.length - 3}`}
                                            />
                                        )}
                                    </div>
                                    {due ? (
                                        due.overdue ? (
                                            <span className="flex h-5 items-center gap-1.25 rounded-md bg-destructive/12 px-1.75 font-mono text-[0.6875rem] text-destructive">
                                                <Clock className="size-2.75" />
                                                {due.label}
                                            </span>
                                        ) : (
                                            <span className="font-mono text-[0.71875rem] text-muted-foreground">
                                                {due.label}
                                            </span>
                                        )
                                    ) : (
                                        <span className="font-mono text-[0.71875rem] text-muted-foreground">
                                            No due date
                                        </span>
                                    )}
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
