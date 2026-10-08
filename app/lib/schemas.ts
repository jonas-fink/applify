import { z } from 'zod';
import { PRIORITIES } from './definitions';

export const RegisterSchema = z.object({
    name: z.string().trim().min(1, 'Name is required.'),
    email: z.email('Invalid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters long.'),
});

export const ProjectSchema = z.object({
    id: z.string(),
    user_id: z.string(),
    title: z
        .string()
        .trim()
        .min(1, 'Title is required.')
        .max(100, 'Title must be at most 100 characters.'),
    description: z
        .string()
        .trim()
        .optional()
        .transform((v) => v || undefined),
    status: z.enum(['open', 'in progress', 'done']),
    due: z
        .union([z.literal(''), z.iso.date('Invalid due date.')])
        .optional()
        .transform((v) => v || undefined),
    created_at: z.string(),
    updated_at: z.string(),
});

export const TaskSchema = z.object({
    id: z.string(),
    project_id: z.string(),
    title: z.string().trim().min(1, 'Title is required.'),
    description: z
        .string()
        .trim()
        .optional()
        .transform((v) => v || undefined),
    status: z.enum(['open', 'in progress', 'done', 'archived']),
    due: z
        .union([z.literal(''), z.iso.date('Invalid due date.')])
        .optional()
        .transform((v) => v || undefined),
    priority: z
        .union([z.literal(''), z.enum(PRIORITIES)])
        .optional()
        .transform((v) => v || undefined),
    created_at: z.string(),
    updated_at: z.string(),
});

export const SubTaskSchema = z.object({
    id: z.string(),
    task_id: z.string(),
    title: z.string().trim().min(1, 'Title is required.'),
    description: z
        .string()
        .trim()
        .optional()
        .transform((v) => v || undefined),
    status: z.enum(['open', 'in progress', 'done']),
});

export const CreateTask = TaskSchema.omit({
    id: true,
    project_id: true,
    created_at: true,
    updated_at: true,
});

export const CreateSubTask = SubTaskSchema.omit({
    id: true,
    task_id: true,
});

export const CreateProject = ProjectSchema.omit({
    id: true,
    user_id: true,
    created_at: true,
    updated_at: true,
});

export const UpdateProject = CreateProject;
export const UpdateTask = CreateTask;
export const UpdateSubTask = CreateSubTask;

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
