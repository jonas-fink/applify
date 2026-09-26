'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { sql } from './data';

export const removeMember = async (
    projectId: string,
    memberId: string,
): Promise<{ message?: string }> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return { message: 'You must be signed in.' };
    }
    if (memberId === userId) {
        return { message: "You can't remove yourself." };
    }

    const [actor] = await sql<{ role: string }[]>`
        SELECT role FROM project_members
        WHERE project_id = ${projectId} AND user_id = ${userId}
    `;
    if (!actor || actor.role !== 'owner') {
        return {
            message: "You don't have permission to remove people from this project.",
        };
    }

    const [target] = await sql<{ role: string }[]>`
        SELECT role FROM project_members
        WHERE project_id = ${projectId} AND user_id = ${memberId}
    `;
    if (!target) {
        return { message: 'That person is not on this project.' };
    }

    if (target.role === 'owner') {
        const [{ owners }] = await sql<{ owners: number }[]>`
            SELECT count(*)::int AS owners
            FROM project_members
            WHERE project_id = ${projectId} AND role = 'owner'
        `;
        if (owners <= 1) {
            return { message: "You can't remove the last owner." };
        }
    }

    const result = await sql.begin(async (tx) => {
        await tx`
            UPDATE tasks
            SET assignee_id = NULL, updated_at = now()
            WHERE project_id = ${projectId} AND assignee_id = ${memberId}
        `;
        return await tx`
            DELETE FROM project_members
            WHERE project_id = ${projectId} AND user_id = ${memberId}
        `;
    });
    if (result.count === 0) {
        return { message: 'That person is not on this project.' };
    }

    revalidatePath('/dashboard', 'layout');
    return {};
};
