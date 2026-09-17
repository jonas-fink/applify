'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { sql } from './data';
import { CreateProject, UpdateProject, type ProjectState } from './schemas';

export const createProject = async (
    _prevState: ProjectState,
    formData: FormData,
): Promise<ProjectState> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return { message: 'You must be signed in to create a project.' };
    }

    const validatedFields = CreateProject.safeParse({
        title: formData.get('title'),
        description: formData.get('description') ?? undefined,
        status: formData.get('status'),
        due: formData.get('due') ?? undefined,
    });

    if (!validatedFields.success) {
        return {
            errors: z.flattenError(validatedFields.error).fieldErrors,
            message: 'Missing fields. Failed to Create Project.',
        };
    }

    const { title, description, status, due } = validatedFields.data;

    try {
        await sql`
            INSERT INTO projects (user_id, title, description, status, due)
            VALUES (${userId}, ${title}, ${description ?? null}, ${status}, ${due ?? null})`;
    } catch (error) {
        console.error('createProject failed:', error);
        return { message: 'Database error: Failed to create project.' };
    }

    revalidatePath('/dashboard/projects');
    redirect('/dashboard/projects');
};

export const updateProject = async (
    id: string,
    _prevState: ProjectState,
    formData: FormData,
): Promise<ProjectState> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return { message: 'You have to be logged in to update a project' };
    }
    const validatedFields = UpdateProject.safeParse({
        title: formData.get('title'),
        description: formData.get('description') ?? undefined,
        status: formData.get('status'),
        due: formData.get('due') ?? undefined,
    });

    if (!validatedFields.success) {
        return {
            errors: z.flattenError(validatedFields.error).fieldErrors,
            message: 'Missing fields. Failed to update project',
        };
    }

    const { title, description, status, due } = validatedFields.data;

    try {
        const result = await sql`
    UPDATE projects
    SET title = ${title}, description = ${description ?? null}, status = ${status}, due = ${due ?? null}, updated_at = now()
    WHERE id = ${id} AND user_id = ${userId}
    `;
        if (result.count === 0) {
            return {
                message: 'Project not found or you do not have access to it',
            };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Database Error: Failed to update project' };
    }

    revalidatePath('/dashboard/projects');
    redirect('/dashboard/projects');
};

export const deleteProject = async (id: string) => {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
        return { message: 'You have to be logged in to delete a project' };
    }

    try {
        const result = await sql`
    DELETE FROM projects
    WHERE id = ${id} AND user_id = ${userId}
    `;
        if (result.count === 0) {
            return {
                message: 'Project not found or you do not have access to it',
            };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Database Error: Failed to delete project' };
    }

    revalidatePath('/dashboard/projects');
    redirect('/dashboard/projects');
};
