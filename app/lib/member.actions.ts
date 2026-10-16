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

export const transferOwnership = async (
    projectId: string,
    memberId: string,
): Promise<{ message?: string }> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return { message: 'You must be signed in.' };
    }
    if (memberId === userId) {
        return { message: 'You already own this project.' };
    }

    let message: string | undefined;
    try {
        message = await sql.begin(async (tx) => {
            const [actor] = await tx`
                SELECT 1 FROM project_members
                WHERE project_id = ${projectId} AND user_id = ${userId} AND role = 'owner'
                FOR UPDATE
            `;
            if (!actor) return 'Only the project owner can transfer it.';

            const promoted = await tx`
                UPDATE project_members SET role = 'owner'
                WHERE project_id = ${projectId} AND user_id = ${memberId} AND role = 'member'
            `;
            if (promoted.count === 0) return 'That person is not a member of this project.';

            await tx`
                UPDATE project_members SET role = 'member'
                WHERE project_id = ${projectId} AND user_id = ${userId}
            `;
            await tx`
                UPDATE projects SET user_id = ${memberId}, updated_at = now()
                WHERE id = ${projectId}
            `;
            return undefined;
        });
    } catch (error) {
        console.error(error);
        return { message: 'Database error: Failed to transfer the project.' };
    }
    if (message) return { message };

    revalidatePath('/dashboard', 'layout');
    return {};
};
