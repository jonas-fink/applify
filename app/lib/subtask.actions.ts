'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { sql } from './data';
import { CreateSubTask, UpdateSubTask, type ProjectState } from './schemas';

export const createSubTask = async (
    projectId: string,
    taskId: string,
    _prevState: ProjectState,
    formData: FormData,
): Promise<ProjectState> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return { message: 'You must be signed in to create a subtask.' };
    }

    const validateFields = CreateSubTask.safeParse({
        title: formData.get('title'),
        description: formData.get('description') ?? undefined,
        status: formData.get('status'),
    });

    if (!validateFields.success) {
        return {
            errors: z.flattenError(validateFields.error).fieldErrors,
            message: 'Missing fields. Failed to create subtask.',
        };
    }

    const { title, description, status } = validateFields.data;

    try {
        const result = await sql`
            INSERT INTO subtasks (task_id, title, description, status)
            SELECT t.id, ${title}, ${description ?? null}, ${status}
            FROM tasks t
            JOIN projects p ON p.id = t.project_id
            WHERE t.id = ${taskId} AND p.id = ${projectId} AND p.user_id = ${userId}
            `;
        if (result.count === 0) {
            return {
                message: 'Task not found or you do not have access to it',
            };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Database error: Failed to create subtask.' };
    }

    revalidatePath(`/dashboard/projects/${projectId}`);
    redirect(`/dashboard/projects/${projectId}`);
};

export const updateSubTask = async (
    projectId: string,
    subTaskId: string,
    _prevState: ProjectState,
    formData: FormData,
): Promise<ProjectState> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return { message: 'You have to be signed in to update a subtask.' };
    }

    const validateFields = UpdateSubTask.safeParse({
        title: formData.get('title'),
        description: formData.get('description') ?? undefined,
        status: formData.get('status'),
    });

    if (!validateFields.success) {
        return {
            errors: z.flattenError(validateFields.error).fieldErrors,
            message: 'Missing fields. Failed to update subtask.',
        };
    }

    const { title, description, status } = validateFields.data;

    try {
        const result = await sql`
            UPDATE subtasks s
            SET title = ${title}, description = ${description ?? null}, status = ${status}
            FROM tasks t
            JOIN projects p ON p.id = t.project_id
            WHERE s.id = ${subTaskId} AND s.task_id = t.id
              AND p.id = ${projectId} AND p.user_id = ${userId}
            `;
        if (result.count === 0) {
            return {
                message: 'Subtask not found or you do not have access to it',
            };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Database Error: Failed to update subtask.' };
    }

    revalidatePath(`/dashboard/projects/${projectId}`);
    redirect(`/dashboard/projects/${projectId}`);
};

export const deleteSubTask = async (projectId: string, subTaskId: string) => {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
        return { message: 'You have to be logged in to delete a subtask' };
    }

    try {
        const result = await sql`
            DELETE FROM subtasks s
            USING tasks t, projects p
            WHERE s.id = ${subTaskId} AND s.task_id = t.id
              AND t.project_id = p.id
              AND p.id = ${projectId} AND p.user_id = ${userId}
            `;
        if (result.count === 0) {
            return {
                message: 'Subtask not found or you do not have access to it',
            };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Database Error: Failed to delete subtask' };
    }

    revalidatePath(`/dashboard/projects/${projectId}`);
    redirect(`/dashboard/projects/${projectId}`);
};
