import Link from 'next/link';
import clsx from 'clsx';
import type { Project } from '@/app/lib/definitions';
import { InviteControl } from './inviteControl';
import { ProjectEditor } from './projectEditor';
import { ProjectSummary } from './projectSummary';

type Section = 'board' | 'archive' | 'members';

const dueLabel = (due: string | null) =>
    due ? String(due).slice(0, 10) : null;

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
    const due = dueLabel(project.due);
    const isOwner = project.role === 'owner';
    const links: { href: string; label: string; section: Section }[] = [
        {
            href: `/dashboard/projects/${project.id}`,
            label: 'Board',
            section: 'board',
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
        <header className="flex flex-col gap-4 border-b border-sidebar-border px-6 py-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                    <h1 className="font-mono text-3xl font-bold">
                        {project.title}
                    </h1>
                    {project.description && (
                        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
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
            <nav className="flex flex-wrap gap-2">
                {links.map((link) => (
                    <Link
                        key={link.href}
                        href={link.href}
                        aria-current={
                            section === link.section ? 'page' : undefined
                        }
                        className={clsx(
                            'rounded-md px-3 py-1.5 text-sm font-medium',
                            section === link.section
                                ? 'bg-secondary text-secondary-foreground'
                                : 'text-muted-foreground hover:bg-muted',
                        )}
                    >
                        {link.label}
                    </Link>
                ))}
            </nav>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <div className="flex -space-x-2">
                    {project.members.map((member) => (
                        <span
                            key={member.id}
                            title={`${member.name} · ${member.role}`}
                            className="flex size-8 items-center justify-center rounded-full border border-background bg-secondary text-xs font-medium text-secondary-foreground"
                        >
                            {initials(member.name)}
                        </span>
                    ))}
                </div>
                <span>{project.members.map((member) => member.name).join(', ')}</span>
                {due && <span className="text-destructive">Due {due}</span>}
            </div>
            {isOwner && (
                <details className="rounded-lg border border-border px-4 py-3">
                    <summary className="cursor-pointer text-sm font-medium">
                        Edit project
                    </summary>
                    <ProjectEditor project={project} />
                </details>
            )}
        </header>
    );
}
