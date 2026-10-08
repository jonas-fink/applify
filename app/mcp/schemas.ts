import { z } from 'zod';

export const ResponseFormat = z
    .enum(['markdown', 'json'])
    .default('markdown')
    .describe(
        "Use 'markdown' for a readable list, or 'json' when you will pass ids into another tool.",
    );

const title = z
    .string()
    .trim()
    .min(1, 'Title is required.')
    .max(200, 'Title must be at most 200 characters.');

const description = z
    .string()
    .trim()
    .max(4000, 'Description must be at most 4000 characters.')
    .optional()
    .describe('What the work is, in a sentence or two.');

const priority = z.enum(['A', 'B', 'C', 'D']);

export const subtaskFields = z
    .object({
        title: title.describe('Checklist item, for example "Add the login form".'),
        description,
        status: z
            .enum(['open', 'in progress', 'done'])
            .default('open')
            .describe('Board column. Defaults to open.'),
    })
    .strict();

export const taskFields = z
    .object({
        title: title.describe('Task title shown on the board.'),
        description,
        status: z
            .enum(['open', 'in progress', 'done', 'archived'])
            .default('open')
            .describe('Board column. Defaults to open.'),
        due: z.iso
            .date()
            .optional()
            .describe('Due date as YYYY-MM-DD. Omit when there is no deadline.'),
        priority: priority
            .optional()
            .describe('A is most urgent, D least. Omit for no priority.'),
        subtasks: z
            .array(subtaskFields)
            .max(25)
            .optional()
            .describe(
                'Checklist created with the task. Use this when the prompt breaks one piece of work into steps.',
            ),
    })
    .strict();

export const projectIdField = z
    .uuid()
    .describe('Project id from applify_list_projects.');

export const taskIdField = z
    .uuid()
    .describe('Task id from applify_list_tasks or applify_create_task.');

export const subtaskIdField = z
    .uuid()
    .describe('Subtask id from applify_list_tasks.');

const taskStatus = z
    .enum(['open', 'in progress', 'done', 'archived'])
    .describe('Board column: open, in progress, done, or archived.');

const boardStatus = z
    .enum(['open', 'in progress', 'done'])
    .describe('Checklist column: open, in progress, or done.');

export const updateTaskFields = z
    .object({
        project_id: projectIdField,
        task_id: taskIdField,
        title: title.optional().describe('New title. Omit to leave the title.'),
        description: z
            .string()
            .trim()
            .max(4000)
            .nullable()
            .optional()
            .describe('New description. Null clears it. Omit to leave it.'),
        status: taskStatus
            .optional()
            .describe('Move the task to this column. Omit to leave the status.'),
        due: z
            .union([z.iso.date(), z.literal(''), z.null()])
            .optional()
            .describe(
                'Due date as YYYY-MM-DD. Null or an empty string clears it. Omit to leave it.',
            ),
        priority: z
            .union([priority, z.literal(''), z.null()])
            .optional()
            .describe(
                'A (most urgent) to D. Null or an empty string clears it. Omit to leave it.',
            ),
        assignee: z
            .string()
            .trim()
            .max(200)
            .nullable()
            .optional()
            .describe(
                'Who it is assigned to: a member id, name, or email from applify_list_tasks. Null or an empty string unassigns it. Omit to leave the assignee.',
            ),
        response_format: ResponseFormat,
    })
    .strict();

export const updateSubtaskFields = z
    .object({
        project_id: projectIdField,
        task_id: taskIdField,
        subtask_id: subtaskIdField,
        title: title.optional().describe('New checklist title. Omit to leave it.'),
        description: z
            .string()
            .trim()
            .max(4000)
            .nullable()
            .optional()
            .describe('New detail. Null clears it. Omit to leave it.'),
        status: boardStatus
            .optional()
            .describe('Move the checklist item. Omit to leave the status.'),
        response_format: ResponseFormat,
    })
    .strict();
