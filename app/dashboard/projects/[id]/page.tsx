import { fetchProject } from '@/app/lib/data';
import { Status } from '@/app/lib/definitions';
import ProjectHeader from '@/app/ui/project/projectHeader';
import { StatusColumn } from '@/app/ui/project/statusColumn';
import { auth } from '@/auth';
import { notFound } from 'next/navigation';

const STATUSES: Status[] = ['open', 'in progress', 'done'];

export default async function Page(props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    const id = params.id;
    const session = await auth();
    const project = await fetchProject(id, session!.user!.id!);

    if (!project) {
        notFound();
    }

    return (
        <>
            <ProjectHeader project={project} />
            <div className="flex gap-4 p-4 overflow-x-auto">
                {STATUSES.map((status) => (
                    <StatusColumn
                        key={status}
                        status={status}
                        projectId={id}
                        tasks={project.tasks.filter((t) => t.status === status)}
                    />
                ))}
            </div>
        </>
    );
}
