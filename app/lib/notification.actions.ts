'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isUuid, sql } from './data';

export const markNotificationsRead = async () => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return;
    const updated = await sql`
        UPDATE notifications SET read_at = now()
        WHERE user_id = ${userId} AND read_at IS NULL
    `;
    if (updated.count > 0) revalidatePath('/dashboard', 'layout');
};

export const acceptInviteNotification = async (
    id: string,
): Promise<{ message?: string }> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { message: 'You must be signed in.' };
    if (!isUuid(id)) return { message: 'This invite is no longer valid.' };

    let projectId: string | null;
    try {
        projectId = await sql.begin(async (tx) => {
            const [invite] = await tx<{ project_id: string }[]>`
                DELETE FROM notifications
                WHERE id = ${id}
                  AND user_id = ${userId}
                  AND kind = 'invite'
                  AND created_at > now() - interval '7 days'
                RETURNING project_id
            `;
            if (!invite) return null;
            await tx`
                INSERT INTO project_members (project_id, user_id, role)
                VALUES (${invite.project_id}, ${userId}, 'member')
                ON CONFLICT (project_id, user_id) DO NOTHING
            `;
            return invite.project_id;
        });
    } catch (error) {
        console.error(error);
        return { message: 'Could not join this project.' };
    }
    if (!projectId) return { message: 'This invite is no longer valid.' };

    revalidatePath('/dashboard', 'layout');
    redirect(`/dashboard/projects/${projectId}`);
};

export const declineInviteNotification = async (id: string) => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId || !isUuid(id)) return;
    await sql`
        DELETE FROM notifications
        WHERE id = ${id} AND user_id = ${userId} AND kind = 'invite'
    `;
    revalidatePath('/dashboard', 'layout');
};
