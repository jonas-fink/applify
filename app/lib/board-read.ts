import type { BoardStatus, MemberRole, Priority, Status } from './definitions';
import { isUuid, sql } from './data';

export type ProjectBrief = {
    id: string;
    title: string;
    description: string | null;
    status: BoardStatus;
    due: string | null;
    role: MemberRole;
    open_tasks: number;
};

export type MemberBrief = {
    id: string;
    name: string;
    email: string;
    role: MemberRole;
};

export type TaskBrief = {
    id: string;
    title: string;
    description: string | null;
    status: Status;
    due: string | null;
    priority: Priority | null;
    assignee_id: string | null;
    assignee_name: string | null;
    subtasks: {
        id: string;
        title: string;
        description: string | null;
        status: BoardStatus;
    }[];
};

const dateOnly = (value: Date | string | null) => {
    if (value == null) return null;
    if (value instanceof Date) {
        const year = value.getUTCFullYear();
        const month = String(value.getUTCMonth() + 1).padStart(2, '0');
        const day = String(value.getUTCDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    return String(value).slice(0, 10);
};

export const listProjectBriefs = async (
    userId: string,
    limit: number,
    offset: number,
) => {
    const rows = await sql<
        {
            id: string;
            title: string;
            description: string | null;
            status: BoardStatus;
            due: Date | string | null;
            role: MemberRole;
            open_tasks: number;
        }[]
    >`
        SELECT
            p.id,
            p.title,
            p.description,
            p.status,
            p.due,
            viewer.role,
            (
                SELECT count(*)::int FROM tasks t
                WHERE t.project_id = p.id AND t.status <> 'archived'
            ) AS open_tasks
        FROM projects p
        JOIN project_members viewer
          ON viewer.project_id = p.id AND viewer.user_id = ${userId}
        ORDER BY p.updated_at DESC
        LIMIT ${limit} OFFSET ${offset}
    `;
    const [total] = await sql<{ count: number }[]>`
        SELECT count(*)::int AS count
        FROM project_members
        WHERE user_id = ${userId}
    `;
    return {
        total: total?.count ?? 0,
        projects: rows.map((row) => ({
            ...row,
            due: dateOnly(row.due),
        })),
    };
};

export const memberCanAccessProject = async (
    userId: string,
    projectId: string,
) => {
    if (!isUuid(projectId)) return false;
    const [row] = await sql`
        SELECT 1 FROM project_members
        WHERE project_id = ${projectId} AND user_id = ${userId}
    `;
    return Boolean(row);
};

export const listTaskBriefs = async (
    userId: string,
    projectId: string,
    options: {
        limit: number;
        offset: number;
        status?: Status;
        query?: string;
    },
) => {
    const needle = options.query
        ?.trim()
        .replaceAll('%', '')
        .replaceAll('_', '');
    const like = needle ? `%${needle}%` : null;
    const status = options.status ?? null;

    const rows = await sql<
        {
            id: string;
            title: string;
            description: string | null;
            status: Status;
            due: Date | string | null;
            priority: Priority | null;
            assignee_id: string | null;
            assignee_name: string | null;
            subtasks: TaskBrief['subtasks'];
        }[]
    >`
        SELECT
            t.id,
            t.title,
            t.description,
            t.status,
            t.due,
            t.priority,
            t.assignee_id,
            u.name AS assignee_name,
            COALESCE((
                SELECT json_agg(
                    json_build_object(
                        'id', s.id,
                        'title', s.title,
                        'description', s.description,
                        'status', s.status
                    )
                    ORDER BY s.title
                )
                FROM subtasks s
                WHERE s.task_id = t.id
            ), '[]') AS subtasks
        FROM tasks t
        JOIN project_members m
          ON m.project_id = t.project_id AND m.user_id = ${userId}
        LEFT JOIN users u ON u.id = t.assignee_id
        WHERE t.project_id = ${projectId}
          AND (${status}::text IS NULL OR t.status = ${status})
          AND (${like}::text IS NULL OR t.title ILIKE ${like})
        ORDER BY t.created_at
        LIMIT ${options.limit} OFFSET ${options.offset}
    `;
    const [total] = await sql<{ count: number }[]>`
        SELECT count(*)::int AS count
        FROM tasks t
        JOIN project_members m
          ON m.project_id = t.project_id AND m.user_id = ${userId}
        WHERE t.project_id = ${projectId}
          AND (${status}::text IS NULL OR t.status = ${status})
          AND (${like}::text IS NULL OR t.title ILIKE ${like})
    `;
    const members = await sql<MemberBrief[]>`
        SELECT u.id, u.name, u.email, pm.role
        FROM project_members pm
        JOIN users u ON u.id = pm.user_id
        WHERE pm.project_id = ${projectId}
          AND EXISTS (
              SELECT 1 FROM project_members viewer
              WHERE viewer.project_id = pm.project_id
                AND viewer.user_id = ${userId}
          )
        ORDER BY pm.joined_at
    `;
    return {
        total: total?.count ?? 0,
        members,
        tasks: rows.map((row) => ({
            ...row,
            due: dateOnly(row.due),
            subtasks: row.subtasks ?? [],
        })),
    };
};
