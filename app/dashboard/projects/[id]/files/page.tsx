import { fetchActiveInvite, fetchProject } from '@/app/lib/data';
import ProjectHeader from '@/app/ui/project/projectHeader';
import { ProjectFiles } from '@/app/ui/project/projectFiles';
import { auth } from '@/auth';
import { notFound } from 'next/navigation';

export default async function Page(props: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ folder?: string | string[] }>;
}) {
    const params = await props.params;
    const { folder } = await props.searchParams;
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) notFound();

    const project = await fetchProject(params.id, userId);
    if (!project) notFound();

    // Unknown or foreign folder ids fall back to the root.
    const folderId =
        project.folders.find((f) => f.id === folder)?.id ?? null;

    const invite =
        project.role === 'owner'
            ? await fetchActiveInvite(project.id, userId)
            : null;

    return (
        <div className="flex min-h-full min-w-0 flex-col">
            <ProjectHeader
                project={project}
                inviteExpiresAt={invite?.expiresAt ?? null}
                section="files"
            />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-7">
                <div>
                    <h2 className="text-lg font-semibold tracking-tight">Files</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Shared with everyone on this project. A file can also be
                        attached to one task and sorted into folders. The uploader or an owner can delete it.
                    </p>
                </div>
                <ProjectFiles
                    projectId={project.id}
                    files={project.files}
                    viewerId={userId}
                    viewerRole={project.role}
                    folders={project.folders}
                    folderId={folderId}
                />
            </div>
        </div>
    );
}
