import { fetchActiveInvite, fetchProject } from '@/app/lib/data';
import ProjectHeader from '@/app/ui/project/projectHeader';
import { RemoveMember } from '@/app/ui/project/removeMember';
import { TransferOwner } from '@/app/ui/project/transferOwner';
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
    const isOwner = project.role === 'owner';

    return (
        <div className="flex min-h-full min-w-0 flex-col">
            <ProjectHeader
                project={project}
                inviteExpiresAt={invite?.expiresAt ?? null}
                section="members"
            />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-7">
                <div>
                    <h2 className="text-lg font-semibold tracking-tight">Members</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {isOwner
                            ? 'Removing someone takes away their access to the board, files, archive, and summary. Their tasks and uploads stay on the project. Tasks assigned to them become unassigned. Make owner hands the project to someone else and makes you a member.'
                            : 'Everyone on this project. Only the owner can remove people or create invite links.'}
                    </p>
                </div>
                <ul className="divide-y divide-border rounded-xl border border-border">
                    {project.members.map((member) => (
                        <li
                            key={member.id}
                            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                        >
                            <div className="min-w-0">
                                <p className="truncate font-medium">
                                    {member.name}
                                </p>
                                <p className="truncate text-sm text-muted-foreground">
                                    {member.email}
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-xs text-muted-foreground capitalize">
                                    {member.role}
                                </span>
                                {isOwner && member.role === 'member' && (
                                    <TransferOwner
                                        projectId={project.id}
                                        memberId={member.id}
                                        name={member.name}
                                    />
                                )}
                                {isOwner && member.id !== userId && (
                                    <RemoveMember
                                        projectId={project.id}
                                        memberId={member.id}
                                        name={member.name}
                                    />
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
