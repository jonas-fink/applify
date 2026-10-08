import Link from 'next/link';
import clsx from 'clsx';
import { ChevronDown, Pencil } from 'lucide-react';
import type { Project } from '@/app/lib/definitions';
import { formatDue } from '@/app/ui/due';
import { InviteControl } from './inviteControl';
import { ProjectEditor } from './projectEditor';
import { ProjectSummary } from './projectSummary';

type Section = 'board' | 'files' | 'archive' | 'members';

const initials = (name: string) => {
    const letters = name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
    return letters || '?';
};

export default function ProjectHeader({
    project,
    inviteExpiresAt,
    section,
}: {
    project: Project;
    inviteExpiresAt: string | null;
    section: Section;
}) {
    const due = formatDue(project.due);
    const isOwner = project.role === 'owner';
    const links: { href: string; label: string; section: Section }[] = [
        {
            href: `/dashboard/projects/${project.id}`,
            label: 'Board',
            section: 'board',
        },
        {
            href: `/dashboard/projects/${project.id}/files`,
            label: 'Files',
            section: 'files',
        },
        {
            href: `/dashboard/projects/${project.id}/archive`,
            label: 'Archive',
            section: 'archive',
        },
        {
            href: `/dashboard/projects/${project.id}/members`,
            label: 'Members',
            section: 'members',
        },
    ];

    return (
        <header className="flex min-w-0 flex-col gap-3.5 border-b border-sidebar-border px-4 pt-5 sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                    <h1 className="text-[1.3125rem] font-semibold tracking-tight">
                        {project.title}
                    </h1>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-[0.78125rem] text-muted-foreground">
                        <div className="flex -space-x-1.5">
                            {project.members.map((member) => (
                                <span
                                    key={member.id}
                                    title={`${member.name} · ${member.role}`}
                                    className="flex size-5 items-center justify-center rounded-full border-2 border-background bg-secondary text-[0.5625rem] font-semibold text-secondary-foreground"
                                >
                                    {initials(member.name)}
                                </span>
                            ))}
                        </div>
                        <span>
                            {project.members.length}{' '}
                            {project.members.length === 1
                                ? 'member'
                                : 'members'}
                        </span>
                        {due && (
                            <>
                                <span className="size-0.75 rounded-full bg-border" />
                                <span
                                    className={clsx(
                                        'font-mono',
                                        due.overdue && 'text-destructive',
                                    )}
                                >
                                    {due.overdue ? 'Overdue ' : 'Due '}
                                    {due.label}
                                </span>
                            </>
                        )}
                    </div>
                    {project.description && (
                        <p className="mt-2.5 max-w-2xl text-[0.8125rem] leading-relaxed text-muted-foreground">
                            {project.description}
                        </p>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <ProjectSummary projectId={project.id} />
                    {isOwner && (
                        <InviteControl
                            projectId={project.id}
                            expiresAt={inviteExpiresAt}
                        />
                    )}
                </div>
            </div>

            {isOwner && (
                <details className="group rounded-lg border border-border bg-card/60 px-3.5 py-2.5">
                    <summary className="flex cursor-pointer list-none items-center gap-2 text-[0.8125rem] font-medium text-muted-foreground hover:text-foreground group-open:text-foreground [&::-webkit-details-marker]:hidden">
                        <Pencil className="size-3.5" />
                        Edit project
                        <ChevronDown className="ml-auto size-4 transition-transform group-open:rotate-180" />
                    </summary>
                    <ProjectEditor project={project} />
                </details>
            )}

            <nav className="-mx-4 flex gap-5 overflow-x-auto px-4 sm:mx-0 sm:gap-6 sm:overflow-visible sm:px-0">
                {links.map((link) => (
                    <Link
                        key={link.href}
                        href={link.href}
                        aria-current={
                            section === link.section ? 'page' : undefined
                        }
                        className={clsx(
                            '-mb-px flex h-9 shrink-0 items-center border-b-2 text-[0.84375rem] transition-colors',
                            section === link.section
                                ? 'border-primary font-semibold text-foreground'
                                : 'border-transparent font-medium text-muted-foreground hover:text-foreground',
                        )}
                    >
                        {link.label}
                    </Link>
                ))}
            </nav>
        </header>
    );
}
