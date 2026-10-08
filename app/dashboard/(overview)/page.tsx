import { fetchProjects } from '@/app/lib/data';
import { CreateProject } from '@/app/ui/dashboard/create-project';
import { DueSoon } from '@/app/ui/dashboard/due-soon';
import { ProjectList } from '@/app/ui/dashboard/project-list';
import { formatDue } from '@/app/ui/due';
import { auth } from '@/auth';
import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Projects',
};

export default async function Page() {
    const session = await auth();
    const projects = await fetchProjects(session!.user!.id!);

    const tasks = projects.flatMap((project) =>
        project.tasks.filter((task) => task.status !== 'archived'),
    );
    const stats = [
        { label: 'Active projects', value: projects.length, tone: '' },
        {
            label: 'Tasks open',
            value: tasks.filter((task) => task.status !== 'done').length,
            tone: '',
        },
        {
            label: 'Done',
            value: tasks.filter((task) => task.status === 'done').length,
            tone: 'text-status-done',
        },
        {
            label: 'Overdue',
            value: tasks.filter(
                (task) =>
                    task.status !== 'done' && formatDue(task.due)?.overdue,
            ).length,
            tone: 'text-destructive',
        },
    ];

    return (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6 md:px-10 md:py-9">
            <div>
                <h1 className="text-[1.625rem] font-semibold tracking-tight">
                    Projects
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                    Boards you own or have joined.
                </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {stats.map((stat) => (
                    <div
                        key={stat.label}
                        className="rounded-xl border border-sidebar-border bg-card/60 px-4 py-3.5"
                    >
                        <div className="text-[0.71875rem] font-medium text-muted-foreground">
                            {stat.label}
                        </div>
                        <div
                            className={`mt-1.5 font-mono text-2xl ${stat.tone || ''}`}
                        >
                            {stat.value}
                        </div>
                    </div>
                ))}
            </div>

            <DueSoon projects={projects} />

            <ProjectList
                projects={projects}
                toolbar={<CreateProject key="create-project" />}
            />
        </div>
    );
}
