import { fetchActiveInvite, fetchProject } from '@/app/lib/data';
import { ArchiveList } from '@/app/ui/project/archiveList';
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
                section="archive"
            />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-7">
                <div>
                    <h2 className="text-lg font-semibold tracking-tight">Archive</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Archived tasks stay with this project, including their
                        checklists. Anyone on the project can open them.
                    </p>
                </div>
                <ArchiveList
                    projectId={project.id}
                    tasks={project.tasks}
                    files={project.files}
                    members={project.members}
                    viewerId={userId}
                    viewerRole={project.role}
                />
            </div>
        </div>
    );
}
