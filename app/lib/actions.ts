'use server';

import { auth, signIn, getUser, createUser } from '@/auth';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { AuthError } from 'next-auth';
import { z } from 'zod';
import { sql } from './data';

// --- Types & Schemas ---

const RegisterSchema = z.object({
    name: z.string().trim().min(1, 'Name is required.'),
    email: z.email('Invalid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters long.'),
});

const ProjectSchema = z.object({
    id: z.string(),
    user_id: z.string(),
    title: z.string(),
    description: z.string().optional(),
    status: z.enum(['open', 'in progress', 'done']),
    due: z.string().optional(),
    created_at: z.string(),
    updated_at: z.string(),
});

const CreateProject = ProjectSchema.omit({
    id: true,
    user_id: true,
    created_at: true,
    updated_at: true,
}).extend({
    title: z.string().trim().min(1, 'Title is required.'),
    description: z
        .string()
        .trim()
        .optional()
        .transform((v) => v || undefined),
    due: z
        .union([z.literal(''), z.iso.date('Invalid due date.')])
        .optional()
        .transform((v) => v || undefined),
});

const UpdateProject = CreateProject;

export type ActionState = { error?: string };

export type ProjectState = {
    errors?: {
        title?: string[];
        description?: string[];
        status?: string[];
        due?: string[];
    };
    message?: string | null;
};

// --- Project / Tasks CRUD ---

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

    revalidatePath('/dashboard');
    redirect('/dashboard');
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

// --- User / Auth ---

export const authenticate = async (
    prevState: string | undefined,
    formData: FormData,
) => {
    try {
        await signIn('credentials', formData);
    } catch (error) {
        if (error instanceof AuthError) {
            switch (error.type) {
                case 'CredentialsSignin':
                    return 'Invalid credentials.';
                default:
                    return 'Something went wrong.';
            }
        }
        throw error;
    }
};

export const registerAction = async (
    prevState: ActionState | null | undefined,
    formData: FormData,
): Promise<ActionState | undefined> => {
    const parsed = RegisterSchema.safeParse({
        name: formData.get('name'),
        email: formData.get('email'),
        password: formData.get('password'),
    });
    if (!parsed.success) {
        return { error: parsed.error.issues[0].message };
    }
    const { name, email, password } = parsed.data;

    try {
        const existing = await getUser(email);
        if (existing) {
            return { error: 'A user with this email already exists.' };
        }
        await createUser(name, email, password);
    } catch {
        return { error: 'Database error: Failed to create account.' };
    }

    await signIn('credentials', { email, password, redirectTo: '/dashboard' });
};
