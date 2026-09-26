'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { isUuid, sql } from './data';
import { CreateProject, UpdateProject, type ProjectState } from './schemas';
import { deleteProjectObjects } from './storage';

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
    let id: string;

    try {
        const [row] = await sql<{ id: string }[]>`
            WITH inserted AS (
                INSERT INTO projects (user_id, title, description, status, due)
                VALUES (${userId}, ${title}, ${description ?? null}, ${status}, ${due ?? null})
                RETURNING id
            )
            INSERT INTO project_members (project_id, user_id, role)
            SELECT id, ${userId}, 'owner' FROM inserted
            RETURNING project_id AS id
        `;
        if (!row) {
            return { message: 'Database error: Failed to create project.' };
        }
        id = row.id;
    } catch (error) {
        console.error('createProject failed:', error);
        return { message: 'Database error: Failed to create project.' };
    }

    revalidatePath('/dashboard', 'layout');
    redirect(`/dashboard/projects/${id}`);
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
            UPDATE projects AS p
            SET title = ${title}, description = ${description ?? null}, status = ${status}, due = ${due ?? null}, updated_at = now()
            FROM project_members m
            WHERE p.id = ${id}
              AND m.project_id = p.id
              AND m.user_id = ${userId}
              AND m.role = 'owner'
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

    revalidatePath('/dashboard', 'layout');
    redirect(`/dashboard/projects/${id}`);
};

export const deleteProject = async (
    id: string,
    _prevState: ProjectState,
    _formData: FormData,
): Promise<ProjectState> => {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
        return { message: 'You have to be logged in to delete a project' };
    }

    if (!isUuid(id)) {
        return { message: 'Project not found or you do not have access to it' };
    }

    try {
        const [access] = await sql`
            SELECT 1 FROM project_members
            WHERE project_id = ${id} AND user_id = ${userId} AND role = 'owner'
        `;
        if (!access) {
            return {
                message: 'Project not found or you do not have access to it',
            };
        }

        const [{ count }] = await sql<{ count: number }[]>`
            SELECT count(*)::int AS count
            FROM project_files
            WHERE project_id = ${id}
        `;
        if (count > 0) {
            try {
                await deleteProjectObjects(id);
            } catch (error) {
                console.error(error);
                return { message: 'Could not delete project files from storage.' };
            }
        }

        const result = await sql`
            DELETE FROM projects AS p
            USING project_members m
            WHERE p.id = ${id}
              AND m.project_id = p.id
              AND m.user_id = ${userId}
              AND m.role = 'owner'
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

    revalidatePath('/dashboard', 'layout');
    redirect('/dashboard');
};
