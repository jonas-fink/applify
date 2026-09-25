import { fetchProjects } from '@/app/lib/data';
import { CreateProject } from '@/app/ui/dashboard/create-project';
import { ProjectList } from '@/app/ui/dashboard/project-list';
import { auth } from '@/auth';
import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Projects',
};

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
            <ProjectList projects={projects} />
        </div>
    );
}
