'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Project } from '@/app/lib/definitions';

const dueLabel = (due: string | null) =>
    due ? String(due).slice(0, 10) : null;

export function ProjectList({ projects }: { projects: Project[] }) {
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
            <label className="block max-w-md text-sm">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                    Search
                </span>
                <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search by title or description"
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                />
            </label>
            {projects.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    No projects yet. Create one to open a board and invite
                    your team.
                </p>
            ) : filtered.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    No projects match that search.
                </p>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {filtered.map((project) => {
                        const visible = project.tasks.filter(
                            (task) => task.status !== 'archived',
                        );
                        const total = visible.length;
                        const done = visible.filter(
                            (task) => task.status === 'done',
                        ).length;
                        const due = dueLabel(project.due);
                        return (
                            <Link
                                key={project.id}
                                href={`/dashboard/projects/${project.id}`}
                                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/50"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <h2 className="font-mono text-xl font-bold">
                                        {project.title}
                                    </h2>
                                    <span className="shrink-0 text-xs text-muted-foreground capitalize">
                                        {project.role}
                                    </span>
                                </div>
                                {project.description && (
                                    <p className="line-clamp-2 text-sm text-muted-foreground">
                                        {project.description}
                                    </p>
                                )}
                                <div className="h-1 overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full bg-primary"
                                        style={{
                                            width: total
                                                ? `${(done / total) * 100}%`
                                                : '0%',
                                        }}
                                    />
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">
                                        {total === 0
                                            ? 'No tasks'
                                            : `${done}/${total} done`}
                                    </span>
                                    {due && (
                                        <span className="font-medium text-destructive">
                                            {due}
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
