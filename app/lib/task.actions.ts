'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { sql } from './data';
import { CreateTask, UpdateTask, type ProjectState } from './schemas';
import type { Status } from './definitions';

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
    });

    if (!validateFields.success) {
        return {
            errors: z.flattenError(validateFields.error).fieldErrors,
            message: 'Missing fields. Failed to Create Task.',
        };
    }

    const { title, description, status, due } = validateFields.data;

    try {
        const result = await sql`
            INSERT INTO tasks (project_id, title, description, status, due)
            SELECT id, ${title}, ${description ?? null}, ${status}, ${due ?? null}
            FROM projects
            WHERE id = ${projectId} AND user_id = ${userId}
            `;
        if (result.count === 0) {
            return {
                message: 'Project not found or you do not have access to it',
            };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Database error: Failed to create task.' };
    }

    revalidatePath(`/dashboard/projects/${projectId}`);
    redirect(`/dashboard/projects/${projectId}`);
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
    });

    if (!validateFields.success) {
        return {
            errors: z.flattenError(validateFields.error).fieldErrors,
            message: 'Missing fields. Failed to update task.',
        };
    }

    const { title, description, status, due } = validateFields.data;

    try {
        const result = await sql`
            UPDATE tasks t
            SET title = ${title}, description = ${description ?? null}, status = ${status}, due = ${due ?? null}, updated_at = now()
            FROM projects p
            WHERE t.id = ${taskId} AND t.project_id = p.id
              AND p.id = ${projectId} AND p.user_id = ${userId}`;

        if (result.count === 0) {
            return {
                message: 'Task not found or you do not have access to it',
            };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Database Error: Failed to update task.' };
    }

    revalidatePath(`/dashboard/projects/${projectId}`);
    redirect(`/dashboard/projects/${projectId}`);
};

export const deleteTask = async (projectId: string, taskId: string) => {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
        return { message: 'You have to be logged in to delete a task' };
    }

    try {
        const result = await sql`
            DELETE FROM tasks t
            USING projects p
            WHERE t.id = ${taskId} AND t.project_id = p.id
              AND p.id = ${projectId} AND p.user_id = ${userId}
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

    revalidatePath(`/dashboard/projects/${projectId}`);
    redirect(`/dashboard/projects/${projectId}`);
};

export const moveTask = async (
    projectId: string,
    taskId: string,
    status: Status,
) => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return;

    if (!['open', 'in progress', 'done'].includes(status)) return;

    try {
        await sql`
            UPDATE tasks t
            SET status = ${status}, updated_at = now()
            FROM projects p
            WHERE t.id = ${taskId} AND t.project_id = p.id
              AND p.id = ${projectId} AND p.user_id = ${userId}`;
    } catch (error) {
        console.error(error);
        return;
    }

    revalidatePath(`/dashboard/projects/${projectId}`);
};
