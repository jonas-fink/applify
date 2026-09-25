'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { LogOut } from 'lucide-react';
import type { Project } from '@/app/lib/definitions';
import { signOutAction } from '@/app/lib/actions';

const dueLabel = (due: string | null) =>
    due ? String(due).slice(0, 10) : null;

const Nav = ({ projects }: { projects: Project[] }) => {
    const pathname = usePathname();

    return (
        <div className="flex h-full flex-col p-4">
            <Link href="/dashboard" className="font-mono text-2xl font-bold">
                Applify
            </Link>
            <Link
                href="/dashboard"
                className={clsx(
                    'mt-8 rounded-md px-3 py-2 text-sm font-medium hover:bg-sidebar-accent',
                    pathname === '/dashboard' && 'bg-sidebar-accent text-primary',
                )}
            >
                All projects
            </Link>
            <h2 className="mt-8 mb-2 px-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Projects
            </h2>
            <div className="flex-1 space-y-1 overflow-y-auto">
                {projects.length > 0 ? (
                    projects.map((project) => {
                        const href = `/dashboard/projects/${project.id}`;
                        const due = dueLabel(project.due);
                        return (
                            <Link
                                key={project.id}
                                href={href}
                                className={clsx(
                                    'flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm hover:bg-sidebar-accent',
                                    (pathname === href ||
                                        pathname.startsWith(`${href}/`)) &&
                                        'bg-sidebar-accent text-primary',
                                )}
                            >
                                <span className="truncate">{project.title}</span>
                                {due && (
                                    <span className="shrink-0 text-xs text-destructive">
                                        {due.slice(5)}
                                    </span>
                                )}
                            </Link>
                        );
                    })
                ) : (
                    <p className="px-3 text-sm text-muted-foreground">
                        No projects yet
                    </p>
                )}
            </div>
            <form action={signOutAction} className="mt-4">
                <button
                    type="submit"
                    className="flex h-10 w-full items-center gap-2 rounded-md px-3 text-sm font-medium hover:bg-sidebar-accent"
                >
                    <LogOut className="size-4" />
                    Sign out
                </button>
            </form>
        </div>
    );
};

export default Nav;
