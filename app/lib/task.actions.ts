'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { isUuid, sql } from './data';
import { insertTasks, patchTask } from './task-writes';
import { CreateTask, UpdateTask, type ProjectState } from './schemas';
import type { Status } from './definitions';

const STATUSES: Status[] = ['open', 'in progress', 'done', 'archived'];

export const createTask = async (
    projectId: string,
    _prevState: ProjectState,
    formData: FormData,
): Promise<ProjectState> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return { message: 'You must be signed in to create a task.' };
    }

    const validateFields = CreateTask.safeParse({
        title: formData.get('title'),
        description: formData.get('description') ?? undefined,
        status: formData.get('status'),
        due: formData.get('due') ?? undefined,
        priority: formData.get('priority') ?? undefined,
    });

    if (!validateFields.success) {
        return {
            errors: z.flattenError(validateFields.error).fieldErrors,
            message: 'Missing fields. Failed to Create Task.',
        };
    }

    const { title, description, status, due, priority } = validateFields.data;

    try {
        const created = await insertTasks(userId, projectId, [
            { title, description, status, due, priority },
        ]);
        if (!created) {
            return {
                message: 'Project not found or you do not have access to it',
            };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Database error: Failed to create task.' };
    }

    revalidatePath('/dashboard', 'layout');
    return {};
};

export const updateTask = async (
    projectId: string,
    taskId: string,
    _prevState: ProjectState,
    formData: FormData,
): Promise<ProjectState> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return { message: 'You have to be signed in to update a task.' };
    }
    const validateFields = UpdateTask.safeParse({
        title: formData.get('title'),
        description: formData.get('description') ?? undefined,
        status: formData.get('status'),
        due: formData.get('due') ?? undefined,
        priority: formData.get('priority') ?? undefined,
    });

    if (!validateFields.success) {
        return {
            errors: z.flattenError(validateFields.error).fieldErrors,
            message: 'Missing fields. Failed to update task.',
        };
    }

    const { title, description, status, due, priority } = validateFields.data;
    const rawAssignee = formData.get('assignee');
    const assigneeId =
        rawAssignee == null || rawAssignee === ''
            ? null
            : typeof rawAssignee === 'string' && isUuid(rawAssignee)
              ? rawAssignee
              : undefined;
    if (assigneeId === undefined) {
        return { message: 'Assignee must be someone on this project.' };
    }

    try {
        const patched = await patchTask(userId, projectId, taskId, {
            title,
            description: description ?? null,
            status,
            due: due ?? null,
            priority: priority ?? null,
            assigneeId,
        });
        if (patched === 'assignee') {
            return { message: 'Assignee must be someone on this project.' };
        }
        if (patched === 'not-found') {
            return {
                message: 'Task not found or you do not have access to it',
            };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Database Error: Failed to update task.' };
    }

    revalidatePath('/dashboard', 'layout');
    return {};
};

export const deleteTask = async (
    projectId: string,
    taskId: string,
    _prevState: ProjectState,
    _formData: FormData,
): Promise<ProjectState> => {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
        return { message: 'You have to be logged in to delete a task' };
    }

    try {
        const result = await sql`
            DELETE FROM tasks t
            USING project_members m
            WHERE t.id = ${taskId}
              AND t.project_id = ${projectId}
              AND m.project_id = t.project_id
              AND m.user_id = ${userId}
        `;
        if (result.count === 0) {
            return {
                message: 'Task not found or you do not have access to it',
            };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Database Error: Failed to delete task' };
    }

    revalidatePath('/dashboard', 'layout');
    return {};
};

export const moveTask = async (
    projectId: string,
    taskId: string,
    status: Status,
) => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return;

    if (!STATUSES.includes(status)) return;

    try {
        await sql`
            UPDATE tasks t
            SET status = ${status}, updated_at = now()
            FROM project_members m
            WHERE t.id = ${taskId}
              AND t.project_id = ${projectId}
              AND m.project_id = t.project_id
              AND m.user_id = ${userId}
        `;
    } catch (error) {
        console.error(error);
        return;
    }

    revalidatePath('/dashboard', 'layout');
};
