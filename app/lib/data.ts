import postgres from 'postgres';
import type { Notification, Project } from './definitions';
import { hashInviteToken } from './invite-token';

// Transaction pooler (port 6543) drops prepared statements between queries.
const globalForSql = globalThis as unknown as { sql?: ReturnType<typeof postgres> };

export const sql =
    globalForSql.sql ??
    postgres(process.env.POSTGRES_URL!, { ssl: 'require', prepare: false });

if (process.env.NODE_ENV !== 'production') globalForSql.sql = sql;

export const isUuid = (value: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
    );

const selectProjects = async (
    userId: string,
    where: ReturnType<typeof sql>,
) => {
    const [row] = await sql<{ projects: Project[] }[]>`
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
                        SELECT t.*, u.name AS assignee_name, COALESCE((
                            SELECT json_agg(s) FROM subtasks s WHERE s.task_id = t.id
                        ), '[]') AS subtasks
                        FROM tasks t
                        LEFT JOIN users u ON u.id = t.assignee_id
                        WHERE t.project_id = p.id
                    ) t
                ), '[]') AS tasks,
                COALESCE((
                    SELECT json_agg(f ORDER BY f.created_at DESC) FROM (
                        SELECT
                            pf.id,
                            pf.project_id,
                            pf.task_id,
                            pf.folder_id,
                            pf.uploaded_by,
                            uploader.name AS uploaded_by_name,
                            pf.filename,
                            pf.content_type,
                            pf.size_bytes,
                            pf.created_at,
                            linked.title AS task_title
                        FROM project_files pf
                        JOIN users uploader ON uploader.id = pf.uploaded_by
                        LEFT JOIN tasks linked ON linked.id = pf.task_id
                        WHERE pf.project_id = p.id
                          AND pf.status = 'ready'
                    ) f
                ), '[]') AS files,
                COALESCE((
                    SELECT json_agg(
                        json_build_object(
                            'id', pf.id,
                            'parent_id', pf.parent_id,
                            'name', pf.name,
                            'created_by', pf.created_by
                        )
                        ORDER BY pf.name
                    )
                    FROM project_folders pf
                    WHERE pf.project_id = p.id
                ), '[]') AS folders
            FROM projects p
            JOIN project_members viewer
              ON viewer.project_id = p.id AND viewer.user_id = ${userId}
            WHERE ${where}
        ) project`;
    return row?.projects ?? [];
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
    if (!row?.expires_at) return null;
    const expiresAt = new Date(row.expires_at);
    if (Number.isNaN(expiresAt.getTime())) return null;
    return { expiresAt: expiresAt.toISOString() };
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

export const fetchNotifications = (userId: string) =>
    sql<Notification[]>`
        SELECT
            n.id,
            n.kind,
            n.project_id,
            p.title AS project_title,
            n.task_id,
            t.title AS task_title,
            actor.name AS actor_name,
            n.created_at,
            n.read_at
        FROM notifications n
        JOIN projects p ON p.id = n.project_id
        LEFT JOIN tasks t ON t.id = n.task_id
        LEFT JOIN users actor ON actor.id = n.actor_id
        WHERE n.user_id = ${userId}
          AND (n.kind <> 'invite' OR n.created_at > now() - interval '7 days')
        ORDER BY n.created_at DESC
        LIMIT 30
    `;
