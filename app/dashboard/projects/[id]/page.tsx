import { fetchProject } from '@/app/lib/data';
import { auth } from '@/auth';
import { notFound } from 'next/navigation';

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
            <div className="flex flex-col gap-4 p-4 border-b border-sidebar-border">
                <h1 className="text-3xl font-mono font-bold">
                    {project.title}
                </h1>
                <details open>
                    <summary>Description</summary>
                    {project.description}
                </details>

                <div className="flex justify-between">
                    <p className="text-destructive font-bold">{project.due}</p>
                    <p className="text-muted-foreground">{project.status}</p>
                </div>
            </div>
        </>
    );
}
