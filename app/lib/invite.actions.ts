'use server';

import { randomBytes } from 'node:crypto';
import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { sql } from './data';
import { hashInviteToken } from './invite-token';
import { joinProject } from './join-project';

const INVITE_MS = 7 * 24 * 60 * 60 * 1000;

export type InviteActionState = {
    message?: string;
    token?: string;
};

export const createInvite = async (
    projectId: string,
): Promise<InviteActionState> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return { message: 'You must be signed in to invite people.' };
    }

    const token = randomBytes(32).toString('base64url');
    const tokenHash = hashInviteToken(token);
    const expires = new Date(Date.now() + INVITE_MS);

    try {
        const created = await sql.begin(async (tx) => {
            const owners = await tx`
                SELECT p.id
                FROM projects p
                JOIN project_members m ON m.project_id = p.id
                WHERE p.id = ${projectId}
                  AND m.user_id = ${userId}
                  AND m.role = 'owner'
                FOR UPDATE OF p
            `;
            if (owners.length === 0) return false;

            await tx`
                UPDATE project_invites
                SET revoked_at = now()
                WHERE project_id = ${projectId} AND revoked_at IS NULL
            `;
            await tx`
                INSERT INTO project_invites (project_id, token_hash, created_by, expires_at)
                VALUES (${projectId}, ${tokenHash}, ${userId}, ${expires})
            `;
            return true;
        });

        if (!created) {
            return { message: 'Only the project owner can invite people.' };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Database error: Failed to create invite.' };
    }

    revalidatePath('/dashboard', 'layout');
    return { token };
};

export const revokeInvite = async (
    projectId: string,
): Promise<InviteActionState> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return { message: 'You must be signed in to revoke an invite.' };
    }

    try {
        const result = await sql`
            UPDATE project_invites i
            SET revoked_at = now()
            FROM project_members m
            WHERE i.project_id = ${projectId}
              AND i.revoked_at IS NULL
              AND m.project_id = i.project_id
              AND m.user_id = ${userId}
              AND m.role = 'owner'
        `;
        if (result.count === 0) {
            return {
                message: 'No active invite, or you do not own this project.',
            };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Database error: Failed to revoke invite.' };
    }

    revalidatePath('/dashboard', 'layout');
    return {};
};

export const acceptInvite = async (token: string) => joinProject(token);

export const inviteByEmail = async (
    projectId: string,
    email: string,
): Promise<InviteActionState> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return { message: 'You must be signed in to invite people.' };
    }
    const address = email.trim().toLowerCase();
    if (!address || address.length > 320) {
        return { message: 'Enter an email address.' };
    }

    try {
        const [owner] = await sql`
            SELECT 1 FROM project_members
            WHERE project_id = ${projectId} AND user_id = ${userId} AND role = 'owner'
        `;
        if (!owner) return { message: 'Only the project owner can invite people.' };

        const [invitee] = await sql<{ id: string; member: boolean }[]>`
            SELECT u.id, EXISTS (
                SELECT 1 FROM project_members m
                WHERE m.project_id = ${projectId} AND m.user_id = u.id
            ) AS member
            FROM users u
            WHERE lower(u.email) = ${address}
        `;
        if (!invitee) return { message: 'No Amplify account uses that email.' };
        if (invitee.member) return { message: 'That person is already on this project.' };

        // A repeat invite refreshes the old one instead of stacking.
        await sql`
            INSERT INTO notifications (user_id, kind, project_id, actor_id)
            VALUES (${invitee.id}, 'invite', ${projectId}, ${userId})
            ON CONFLICT (user_id, project_id) WHERE kind = 'invite'
            DO UPDATE SET created_at = now(), read_at = NULL, actor_id = EXCLUDED.actor_id
        `;
    } catch (error) {
        console.error(error);
        return { message: 'Database error: Failed to send the invite.' };
    }

    return {};
};
