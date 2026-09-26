import { fetchActiveInvite, fetchProject } from '@/app/lib/data';
import { Board } from '@/app/ui/project/board';
import ProjectHeader from '@/app/ui/project/projectHeader';
import { auth } from '@/auth';
import { notFound } from 'next/navigation';

export default async function Page(props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) notFound();

    const project = await fetchProject(params.id, userId);
    if (!project) notFound();

    const invite =
        project.role === 'owner'
            ? await fetchActiveInvite(project.id, userId)
            : null;

    return (
        <div className="flex min-h-full min-w-0 flex-col">
            <ProjectHeader
                project={project}
                inviteExpiresAt={invite?.expiresAt ?? null}
                section="board"
            />
            <Board
                projectId={project.id}
                tasks={project.tasks}
                files={project.files}
                members={project.members}
                viewerId={userId}
                viewerRole={project.role}
            />
        </div>
    );
}
