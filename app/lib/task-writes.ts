import type { BoardStatus, Priority, Status } from './definitions';
import { isUuid, sql } from './data';

export type TaskDraft = {
    title: string;
    description?: string;
    status: Status;
    due?: string;
    priority?: Priority;
    subtasks?: SubtaskDraft[];
};

export type SubtaskDraft = {
    title: string;
    description?: string;
    status: BoardStatus;
};

export type CreatedSubtask = {
    id: string;
    title: string;
};

export type CreatedTask = {
    id: string;
    title: string;
    subtasks: CreatedSubtask[];
};

export const insertTasks = async (
    userId: string,
    projectId: string,
    drafts: TaskDraft[],
): Promise<CreatedTask[] | null> => {
    if (!isUuid(projectId) || drafts.length === 0) return null;

    return sql.begin(async (tx) => {
        const [access] = await tx`
            SELECT 1 FROM project_members
            WHERE project_id = ${projectId} AND user_id = ${userId}
        `;
        if (!access) return null;

        const created: CreatedTask[] = [];
        for (const draft of drafts) {
            const [task] = await tx<{ id: string }[]>`
                INSERT INTO tasks (project_id, title, description, status, due, priority)
                VALUES (
                    ${projectId},
                    ${draft.title},
                    ${draft.description ?? null},
                    ${draft.status},
                    ${draft.due ?? null},
                    ${draft.priority ?? null}
                )
                RETURNING id
            `;
            const subtasks: CreatedSubtask[] = [];
            for (const subtask of draft.subtasks ?? []) {
                const [row] = await tx<{ id: string }[]>`
                    INSERT INTO subtasks (task_id, title, description, status)
                    VALUES (
                        ${task.id},
                        ${subtask.title},
                        ${subtask.description ?? null},
                        ${subtask.status}
                    )
                    RETURNING id
                `;
                subtasks.push({ id: row.id, title: subtask.title });
            }
            created.push({ id: task.id, title: draft.title, subtasks });
        }
        return created;
    });
};

export type TaskPatch = {
    title?: string;
    description?: string | null;
    status?: Status;
    due?: string | null;
    priority?: Priority | null;
    assigneeId?: string | null;
};

export type TaskSnapshot = {
    id: string;
    title: string;
    description: string | null;
    status: Status;
    due: string | null;
    priority: Priority | null;
    assignee_id: string | null;
    assignee_name: string | null;
};

export type AssigneeMatch = {
    id: string;
    name: string;
    email: string;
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

export const resolveAssignee = async (
    projectId: string,
    assignee: string,
): Promise<
    | { id: string }
    | { error: 'missing' | 'ambiguous'; matches: AssigneeMatch[] }
> => {
    const needle = assignee.trim();
    if (isUuid(needle)) {
        const [member] = await sql<AssigneeMatch[]>`
            SELECT u.id, u.name, u.email
            FROM project_members m
            JOIN users u ON u.id = m.user_id
            WHERE m.project_id = ${projectId} AND u.id = ${needle}
        `;
        return member ? { id: member.id } : { error: 'missing', matches: [] };
    }

    const exact = await sql<AssigneeMatch[]>`
        SELECT u.id, u.name, u.email
        FROM project_members m
        JOIN users u ON u.id = m.user_id
        WHERE m.project_id = ${projectId}
          AND (lower(u.email) = lower(${needle}) OR lower(u.name) = lower(${needle}))
        ORDER BY u.name
    `;
    if (exact.length === 1) return { id: exact[0].id };
    if (exact.length > 1) return { error: 'ambiguous', matches: exact };

    const safe = needle.replaceAll('%', '').replaceAll('_', '');
    const fuzzy = safe
        ? await sql<AssigneeMatch[]>`
              SELECT u.id, u.name, u.email
              FROM project_members m
              JOIN users u ON u.id = m.user_id
              WHERE m.project_id = ${projectId}
                AND u.name ILIKE ${'%' + safe + '%'}
              ORDER BY u.name
          `
        : [];
    if (fuzzy.length === 1) return { id: fuzzy[0].id };
    if (fuzzy.length > 1) return { error: 'ambiguous', matches: fuzzy };
    return { error: 'missing', matches: [] };
};

export const patchTask = async (
    userId: string,
    projectId: string,
    taskId: string,
    patch: TaskPatch,
): Promise<TaskSnapshot | 'not-found' | 'assignee'> => {
    if (!isUuid(projectId) || !isUuid(taskId)) return 'not-found';
    if (patch.assigneeId && !isUuid(patch.assigneeId)) return 'assignee';

    const titleSet = patch.title !== undefined;
    const descriptionSet = patch.description !== undefined;
    const statusSet = patch.status !== undefined;
    const dueSet = patch.due !== undefined;
    const prioritySet = patch.priority !== undefined;
    const assigneeSet = patch.assigneeId !== undefined;

    if (assigneeSet && patch.assigneeId) {
        const [member] = await sql`
            SELECT 1 FROM project_members
            WHERE project_id = ${projectId} AND user_id = ${patch.assigneeId}
        `;
        if (!member) return 'assignee';
    }

    const [row] = await sql<
        {
            id: string;
            title: string;
            description: string | null;
            status: Status;
            due: Date | string | null;
            priority: Priority | null;
            assignee_id: string | null;
            assignee_name: string | null;
            previous_assignee_id: string | null;
        }[]
    >`
        UPDATE tasks t
        SET
            title = CASE WHEN ${titleSet} THEN ${patch.title ?? ''} ELSE t.title END,
            description = CASE WHEN ${descriptionSet} THEN ${patch.description ?? null} ELSE t.description END,
            status = CASE WHEN ${statusSet} THEN ${patch.status ?? 'open'} ELSE t.status END,
            due = CASE WHEN ${dueSet} THEN ${patch.due ?? null}::date ELSE t.due END,
            priority = CASE WHEN ${prioritySet} THEN ${patch.priority ?? null}::char(1) ELSE t.priority END,
            assignee_id = CASE WHEN ${assigneeSet} THEN ${patch.assigneeId ?? null}::uuid ELSE t.assignee_id END,
            updated_at = now()
        FROM project_members m, tasks old
        WHERE t.id = ${taskId}
          AND t.project_id = ${projectId}
          AND m.project_id = t.project_id
          AND m.user_id = ${userId}
          AND old.id = t.id
        RETURNING
            old.assignee_id AS previous_assignee_id,
            t.id,
            t.title,
            t.description,
            t.status,
            t.due,
            t.priority,
            t.assignee_id,
            (SELECT u.name FROM users u WHERE u.id = t.assignee_id) AS assignee_name
    `;
    if (!row) return 'not-found';

    if (
        row.assignee_id &&
        row.assignee_id !== row.previous_assignee_id &&
        row.assignee_id !== userId
    ) {
        await sql`
            INSERT INTO notifications (user_id, kind, project_id, task_id, actor_id)
            VALUES (${row.assignee_id}, 'assigned', ${projectId}, ${taskId}, ${userId})
        `;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- strip the internal field
    const { previous_assignee_id, ...task } = row;
    return { ...task, due: dateOnly(task.due) };
};

export const patchSubtask = async (
    userId: string,
    projectId: string,
    subtaskId: string,
    patch: {
        title?: string;
        description?: string | null;
        status?: BoardStatus;
    },
    taskId?: string,
): Promise<
    | { id: string; title: string; description: string | null; status: BoardStatus }
    | null
> => {
    if (!isUuid(projectId) || !isUuid(subtaskId)) return null;
    if (taskId !== undefined && !isUuid(taskId)) return null;
    const scopedTask = taskId ?? null;
    const titleSet = patch.title !== undefined;
    const descriptionSet = patch.description !== undefined;
    const statusSet = patch.status !== undefined;
    const [row] = await sql<
        {
            id: string;
            title: string;
            description: string | null;
            status: BoardStatus;
        }[]
    >`
        UPDATE subtasks s
        SET
            title = CASE WHEN ${titleSet} THEN ${patch.title ?? ''} ELSE s.title END,
            description = CASE WHEN ${descriptionSet} THEN ${patch.description ?? null} ELSE s.description END,
            status = CASE WHEN ${statusSet} THEN ${patch.status ?? 'open'} ELSE s.status END
        FROM tasks t
        JOIN project_members m ON m.project_id = t.project_id
        WHERE s.id = ${subtaskId}
          AND s.task_id = t.id
          AND (${scopedTask}::uuid IS NULL OR t.id = ${scopedTask}::uuid)
          AND t.project_id = ${projectId}
          AND m.user_id = ${userId}
        RETURNING s.id, s.title, s.description, s.status
    `;
    return row ?? null;
};

export const insertSubtask = async (
    userId: string,
    projectId: string,
    taskId: string,
    draft: SubtaskDraft,
): Promise<CreatedSubtask | null> => {
    if (!isUuid(projectId) || !isUuid(taskId)) return null;

    const [row] = await sql<{ id: string }[]>`
        INSERT INTO subtasks (task_id, title, description, status)
        SELECT t.id, ${draft.title}, ${draft.description ?? null}, ${draft.status}
        FROM tasks t
        JOIN project_members m ON m.project_id = t.project_id
        WHERE t.id = ${taskId}
          AND t.project_id = ${projectId}
          AND m.user_id = ${userId}
        RETURNING subtasks.id
    `;
    if (!row) return null;
    return { id: row.id, title: draft.title };
};
