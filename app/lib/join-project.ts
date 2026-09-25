import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { sql } from './data';
import { hashInviteToken } from './invite-token';

export const joinProject = async (
    token: string,
): Promise<{ error: string }> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return { error: 'You must be signed in to join this project.' };
    }
    if (token.length === 0 || token.length > 200) {
        return { error: 'This invite link is invalid or has expired.' };
    }

    const tokenHash = hashInviteToken(token);
    let projectId: string;

    try {
        const [invite] = await sql<{ project_id: string }[]>`
            SELECT project_id
            FROM project_invites
            WHERE token_hash = ${tokenHash}
              AND revoked_at IS NULL
              AND expires_at > now()
        `;
        if (!invite) {
            return { error: 'This invite link is invalid or has expired.' };
        }
        await sql`
            INSERT INTO project_members (project_id, user_id, role)
            VALUES (${invite.project_id}, ${userId}, 'member')
            ON CONFLICT (project_id, user_id) DO NOTHING
        `;
        projectId = invite.project_id;
    } catch (error) {
        console.error(error);
        return { error: 'Could not join this project.' };
    }

    redirect(`/dashboard/projects/${projectId}`);
};
