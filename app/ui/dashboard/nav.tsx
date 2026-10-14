'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import {
    Bell,
    Bot,
    CalendarDays,
    Check,
    ChevronDown,
    LayoutGrid,
    LogOut,
    Plus,
} from 'lucide-react';
import type { Project } from '@/app/lib/definitions';
import { signOutAction } from '@/app/lib/actions';
import { formatDue, isoInDays } from '@/app/ui/due';

// Stable per-project accent so a board is recognisable in the list.
const dotColors = [
    'bg-primary',
    'bg-status-progress',
    'bg-status-done',
    'bg-chart-4',
];

// ponytail: derived on read, no stored notifications or read state.
// Add a notifications table when "newly assigned" or activity matters.
const ALERT_DAYS = 3;

const Nav = ({ projects, userId }: { projects: Project[]; userId: string }) => {
    const pathname = usePathname();
    const alertLimit = isoInDays(ALERT_DAYS);
    const alerts = projects
        .flatMap((project) =>
            project.tasks.flatMap((task) => {
                const due = formatDue(task.due);
                return task.assignee_id === userId &&
                    task.status !== 'done' &&
                    task.status !== 'archived' &&
                    due &&
                    due.iso <= alertLimit
                    ? [{ task, project, due }]
                    : [];
            }),
        )
        .sort((a, b) => a.due.iso.localeCompare(b.due.iso));

    return (
        <div className="flex h-full flex-col gap-1 p-3">
            <Link
                href="/dashboard"
                className="flex items-center gap-2.5 px-2 pt-1.5 pb-3.5"
            >
                <span className="flex size-6 items-center justify-center rounded-md bg-primary">
                    <Check
                        className="size-3.5 text-primary-foreground"
                        strokeWidth={3}
                    />
                </span>
                <span className="text-[0.9375rem] font-semibold tracking-tight">
                    Amplify
                </span>
            </Link>

            <Link
                href="/dashboard"
                className={clsx(
                    'flex h-8.5 items-center gap-2.5 rounded-lg px-2.5 text-[0.84375rem] font-medium transition-colors',
                    pathname === '/dashboard'
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                        : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                )}
            >
                <LayoutGrid
                    className={clsx(
                        'size-3.75',
                        pathname === '/dashboard' && 'text-primary',
                    )}
                />
                All projects
            </Link>

            <Link
                href="/dashboard/calendar"
                className={clsx(
                    'flex h-8.5 items-center gap-2.5 rounded-lg px-2.5 text-[0.84375rem] font-medium transition-colors',
                    pathname === '/dashboard/calendar'
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                        : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                )}
            >
                <CalendarDays
                    className={clsx(
                        'size-3.75',
                        pathname === '/dashboard/calendar' && 'text-primary',
                    )}
                />
                Calendar
            </Link>

            <details className="group">
                <summary className="flex h-8.5 cursor-pointer list-none items-center gap-2.5 rounded-lg px-2.5 text-[0.84375rem] font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground [&::-webkit-details-marker]:hidden">
                    <Bell className="size-3.75" />
                    Due for you
                    {alerts.length > 0 && (
                        <span
                            className={clsx(
                                'ml-auto flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 font-mono text-[0.625rem] font-semibold',
                                alerts.some((alert) => alert.due.overdue)
                                    ? 'bg-destructive text-white'
                                    : 'bg-primary text-primary-foreground',
                            )}
                        >
                            {alerts.length}
                        </span>
                    )}
                    <ChevronDown
                        className={clsx(
                            'size-3.5 transition-transform group-open:rotate-180',
                            alerts.length === 0 && 'ml-auto',
                        )}
                    />
                </summary>
                <div className="mt-0.5 mb-1 space-y-0.5 pl-3">
                    {alerts.length === 0 ? (
                        <p className="px-2.5 py-1.5 text-[0.78125rem] text-muted-foreground">
                            Nothing assigned to you is due in the next{' '}
                            {ALERT_DAYS} days.
                        </p>
                    ) : (
                        alerts.map(({ task, project, due }) => (
                            <Link
                                key={task.id}
                                href={`/dashboard/projects/${project.id}`}
                                className="block rounded-lg px-2.5 py-1.5 hover:bg-sidebar-accent"
                            >
                                <span className="block truncate text-[0.8125rem]">
                                    {task.title}
                                </span>
                                <span className="flex justify-between gap-2 text-[0.6875rem] text-muted-foreground">
                                    <span className="truncate">
                                        {project.title}
                                    </span>
                                    <span
                                        className={clsx(
                                            'shrink-0 font-mono',
                                            due.overdue && 'text-destructive',
                                        )}
                                    >
                                        {due.label}
                                    </span>
                                </span>
                            </Link>
                        ))
                    )}
                </div>
            </details>

            <div className="flex items-center justify-between px-2.5 pt-5 pb-1.5">
                <span className="text-[0.6875rem] font-semibold tracking-[0.07em] text-muted-foreground uppercase">
                    Projects
                </span>
                <Link
                    href="/dashboard"
                    aria-label="New project"
                    className="flex size-5.5 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
                >
                    <Plus className="size-3.5" />
                </Link>
            </div>

            <div className="flex-1 space-y-0.5 overflow-y-auto">
                {projects.length > 0 ? (
                    projects.map((project, index) => {
                        const href = `/dashboard/projects/${project.id}`;
                        const active =
                            pathname === href || pathname.startsWith(`${href}/`);
                        const due = formatDue(project.due);
                        const open = project.tasks.filter(
                            (task) => task.status !== 'archived',
                        ).length;
                        return (
                            <Link
                                key={project.id}
                                href={href}
                                className={clsx(
                                    'flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[0.84375rem] transition-colors',
                                    active
                                        ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                                        : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                                )}
                            >
                                <span
                                    className={clsx(
                                        'size-1.5 shrink-0 rounded-xs',
                                        dotColors[index % dotColors.length],
                                    )}
                                />
                                <span className="flex-1 truncate">
                                    {project.title}
                                </span>
                                <span
                                    className={clsx(
                                        'shrink-0 font-mono text-[0.6875rem]',
                                        due?.overdue
                                            ? 'text-destructive'
                                            : 'text-muted-foreground',
                                    )}
                                >
                                    {due?.overdue ? due.label : open}
                                </span>
                            </Link>
                        );
                    })
                ) : (
                    <p className="px-2.5 text-[0.8125rem] text-muted-foreground">
                        No projects yet
                    </p>
                )}
            </div>

            <Link
                href="/dashboard/agents"
                className={clsx(
                    'mt-2 flex h-8.5 items-center gap-2.5 rounded-lg px-2.5 text-[0.84375rem] font-medium transition-colors',
                    pathname === '/dashboard/agents'
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                        : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                )}
            >
                <Bot
                    className={clsx(
                        'size-3.75',
                        pathname === '/dashboard/agents' && 'text-primary',
                    )}
                />
                Agents
            </Link>

            <form
                action={signOutAction}
                className="mt-2 border-t border-sidebar-border pt-2.5"
            >
                <button
                    type="submit"
                    className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[0.84375rem] font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
                >
                    <LogOut className="size-3.75" />
                    Sign out
                </button>
            </form>
        </div>
    );
};

export default Nav;
