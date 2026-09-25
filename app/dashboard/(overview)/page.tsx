import Link from 'next/link';
import { fetchProjects } from '@/app/lib/data';
import { CreateProject } from '@/app/ui/dashboard/create-project';
import { auth } from '@/auth';
import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Projects',
};

const dueLabel = (due: string | null) =>
    due ? String(due).slice(0, 10) : null;

export default async function Page() {
    const session = await auth();
    const projects = await fetchProjects(session!.user!.id!);

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-6 md:p-10">
            <div>
                <h1 className="font-mono text-3xl font-bold">Projects</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Boards you own or have joined. Invite your team, then
                    create tasks and tick them off together.
                </p>
            </div>
            <CreateProject />
            {projects.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {projects.map((project) => {
                        const total = project.tasks.length;
                        const done = project.tasks.filter(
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
            ) : (
                <p className="text-sm text-muted-foreground">
                    No projects yet. Create one to open a board and invite
                    your team.
                </p>
            )}
        </div>
    );
}
