import postgres from 'postgres';
import type { Project } from './definitions';
import { hashInviteToken } from './invite-token';

export const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

const isUuid = (value: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
    );

const selectProjects = async (
    userId: string,
    where: ReturnType<typeof sql>,
) => {
    const [{ projects }] = await sql<{ projects: Project[] }[]>`
        SELECT COALESCE(json_agg(project ORDER BY project.created_at DESC), '[]') AS projects FROM (
            SELECT
                p.id,
                p.user_id,
                p.title,
                p.description,
                p.status,
                p.due,
                p.created_at,
                p.updated_at,
                viewer.role,
                COALESCE((
                    SELECT json_agg(
                        json_build_object(
                            'id', u.id,
                            'name', u.name,
                            'email', u.email,
                            'role', pm.role
                        )
                        ORDER BY pm.joined_at
                    )
                    FROM project_members pm
                    JOIN users u ON u.id = pm.user_id
                    WHERE pm.project_id = p.id
                ), '[]') AS members,
                COALESCE((
                    SELECT json_agg(t ORDER BY t.created_at) FROM (
                        SELECT t.*, COALESCE((
                            SELECT json_agg(s) FROM subtasks s WHERE s.task_id = t.id
                        ), '[]') AS subtasks
                        FROM tasks t WHERE t.project_id = p.id
                    ) t
                ), '[]') AS tasks
            FROM projects p
            JOIN project_members viewer
              ON viewer.project_id = p.id AND viewer.user_id = ${userId}
            WHERE ${where}
        ) project`;
    return projects;
};

export const fetchProjects = (userId: string) =>
    selectProjects(userId, sql`TRUE`);

export const fetchProject = async (id: string, userId: string) => {
    if (!isUuid(id)) return null;
    const [project] = await selectProjects(userId, sql`p.id = ${id}`);
    return project ?? null;
};

export const fetchActiveInvite = async (projectId: string, userId: string) => {
    const [row] = await sql<{ expires_at: Date | string }[]>`
        SELECT i.expires_at
        FROM project_invites i
        JOIN project_members m ON m.project_id = i.project_id
        WHERE i.project_id = ${projectId}
          AND m.user_id = ${userId}
          AND m.role = 'owner'
          AND i.revoked_at IS NULL
          AND i.expires_at > now()
        ORDER BY i.created_at DESC
        LIMIT 1
    `;
    if (!row) return null;
    return { expiresAt: new Date(row.expires_at).toISOString() };
};

export const fetchInvitePreview = async (token: string) => {
    if (token.length === 0 || token.length > 200) return null;
    const tokenHash = hashInviteToken(token);
    const [row] = await sql<{ title: string }[]>`
        SELECT p.title
        FROM project_invites i
        JOIN projects p ON p.id = i.project_id
        WHERE i.token_hash = ${tokenHash}
          AND i.revoked_at IS NULL
          AND i.expires_at > now()
    `;
    return row ?? null;
};
