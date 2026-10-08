import type { ServerContext } from '@modelcontextprotocol/server';
import { McpServer } from '@modelcontextprotocol/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import {
    listProjectBriefs,
    listTaskBriefs,
    memberCanAccessProject,
} from '@/app/lib/board-read';
import { insertSubtask, insertTasks, patchSubtask, patchTask, resolveAssignee } from '@/app/lib/task-writes';
import { fail, clipText, present } from './format';
import {
    ResponseFormat,
    projectIdField,
    subtaskFields,
    taskFields,
    taskIdField,
    updateSubtaskFields,
    updateTaskFields,
} from './schemas';

const actor = (ctx: ServerContext) => {
    const userId = ctx.http?.authInfo?.extra?.userId;
    return typeof userId === 'string' ? userId : null;
};

const page = {
    limit: z
        .number()
        .int()
        .min(1)
        .max(50)
        .default(20)
        .describe('Maximum rows to return, 1-50. Defaults to 20.'),
    offset: z
        .number()
        .int()
        .min(0)
        .default(0)
        .describe('Rows to skip. Use next_offset from the previous page.'),
    response_format: ResponseFormat,
};

const noUser = () =>
    fail(
        'This request is not tied to an Amplify user. Reconnect with an agent key from the Agents page.',
    );

const noProject = () =>
    fail(
        'Project not found, or this key cannot access it. Call applify_list_projects and use one of those ids.',
    );

const refresh = () => {
    revalidatePath('/dashboard', 'layout');
};

export const registerApplifyTools = (server: McpServer) => {
    server.registerTool(
        'applify_list_projects',
        {
            title: 'List Amplify projects',
            description: `List the Amplify boards this agent key can access.

Call this before creating a task so you use a real project id. Results are the boards the key's user owns or has joined.

Args:
  - limit (number): Page size, 1-50, default 20
  - offset (number): Rows to skip, default 0
  - response_format ('markdown' | 'json'): Default markdown

Returns projects with id, title, description, status, due, role, and how many tasks are still on the board. Pagination includes total, has_more, and next_offset.`,
            inputSchema: z.object(page).strict(),
            annotations: {
                readOnlyHint: true,
                destructiveHint: false,
                idempotentHint: true,
                openWorldHint: true,
            },
        },
        async ({ limit, offset, response_format }, ctx) => {
            const userId = actor(ctx);
            if (!userId) return noUser();
            try {
                const { projects, total } = await listProjectBriefs(
                    userId,
                    limit,
                    offset,
                );
                const data = {
                    total,
                    count: projects.length,
                    offset,
                    has_more: offset + projects.length < total,
                    next_offset: offset + projects.length,
                    projects: projects.map((project) => ({
                        ...project,
                        description: clipText(project.description),
                    })),
                };
                const lines = projects.map(
                    (project) =>
                        `- ${project.title} (\`${project.id}\`) — ${project.status}, ${project.open_tasks} on the board${project.due ? `, due ${project.due}` : ''}`,
                );
                const markdown =
                    projects.length === 0
                        ? 'No projects. This user has no boards yet.'
                        : `## Projects\n${lines.join('\n')}\n\n${data.has_more ? `More results at offset ${data.next_offset}.` : `${total} total.`}`;
                return present(data, markdown, response_format);
            } catch (error) {
                console.error(error);
                return fail('Could not list projects. Try again in a moment.');
            }
        },
    );

    server.registerTool(
        'applify_list_tasks',
        {
            title: 'List tasks on a project',
            description: `List tasks on one Amplify project, including each task's subtasks.

Use this to find a task before changing it with applify_update_task, or before adding a subtask. Match the user's words against titles with query. The members list is who can be assigned.

Args:
  - project_id (string): UUID from applify_list_projects
  - query (string, optional): Case-insensitive title match
  - status ('open' | 'in progress' | 'done' | 'archived', optional): Column filter
  - limit, offset, response_format: Same pagination as applify_list_projects

Returns task ids, titles, descriptions, status, due date, priority, assignee id and name, subtasks, and the project members.`,
            inputSchema: z
                .object({
                    project_id: projectIdField,
                    query: z
                        .string()
                        .trim()
                        .max(200)
                        .optional()
                        .describe('Match task titles. Omit to list the project.'),
                    status: z
                        .enum(['open', 'in progress', 'done', 'archived'])
                        .optional()
                        .describe('Only tasks in this column.'),
                    ...page,
                })
                .strict(),
            annotations: {
                readOnlyHint: true,
                destructiveHint: false,
                idempotentHint: true,
                openWorldHint: true,
            },
        },
        async (
            { project_id, query, status, limit, offset, response_format },
            ctx,
        ) => {
            const userId = actor(ctx);
            if (!userId) return noUser();
            try {
                if (!(await memberCanAccessProject(userId, project_id))) {
                    return noProject();
                }
                const { tasks, total, members } = await listTaskBriefs(
                    userId,
                    project_id,
                    { limit, offset, status, query },
                );
                const data = {
                    project_id,
                    total,
                    count: tasks.length,
                    offset,
                    has_more: offset + tasks.length < total,
                    next_offset: offset + tasks.length,
                    members,
                    tasks: tasks.map((task) => ({
                        ...task,
                        description: clipText(task.description),
                        subtasks: task.subtasks.map((subtask) => ({
                            ...subtask,
                            description: clipText(subtask.description, 200),
                        })),
                    })),
                };
                const lines = tasks.map((task) => {
                    const checks = task.subtasks
                        .map(
                            (subtask) =>
                                `  - ${subtask.title} (\`${subtask.id}\`) — ${subtask.status}`,
                        )
                        .join('\n');
                    return `- ${task.title} (\`${task.id}\`) — ${task.status}${task.priority ? `, priority ${task.priority}` : ''}${task.due ? `, due ${task.due}` : ''}${task.assignee_name ? `, assigned to ${task.assignee_name} (\`${task.assignee_id}\`)` : ''}${checks ? `\n${checks}` : ''}`;
                });
                const people = members
                    .map(
                        (member) =>
                            `- ${member.name} (\`${member.id}\`) — ${member.email}`,
                    )
                    .join('\n');
                const markdown =
                    tasks.length === 0
                        ? `No tasks matched. Create one with applify_create_task, or drop the query and status filters.${people ? `\n\n## Members\n${people}` : ''}`
                        : `## Tasks\n${lines.join('\n')}\n\n${data.has_more ? `More results at offset ${data.next_offset}.` : `${total} total.`}${people ? `\n\n## Members\n${people}` : ''}`;
                return present(data, markdown, response_format);
            } catch (error) {
                console.error(error);
                return fail('Could not list tasks. Try again in a moment.');
            }
        },
    );

    server.registerTool(
        'applify_create_task',
        {
            title: 'Create an Amplify task',
            description: `Create a task on an Amplify board, and optionally its subtasks in the same step.

Use this when someone asks an agent to add work, file a task, or break a request into a task plus a checklist. Pass subtasks when the prompt already names the steps. Do not use this to append a step to a task that already exists; use applify_create_subtask for that.

The task is created as the key's user, and only on a project that user belongs to. Creating the same title twice creates two tasks.

Args:
  - project_id (string): UUID from applify_list_projects
  - title (string): Required, at most 200 characters
  - description (string, optional)
  - status: open (default), in progress, done, or archived
  - due (string, optional): YYYY-MM-DD
  - priority ('A' | 'B' | 'C' | 'D', optional): A is most urgent
  - subtasks (array, optional): Up to 25 items, each with title and optional description and status

Returns the new task id and each subtask id.`,
            inputSchema: taskFields
                .extend({
                    project_id: projectIdField,
                    response_format: ResponseFormat,
                })
                .strict(),
            outputSchema: z.object({
                project_id: z.string(),
                task: z.object({
                    id: z.string(),
                    title: z.string(),
                    subtasks: z.array(
                        z.object({ id: z.string(), title: z.string() }),
                    ),
                }),
            }),
            annotations: {
                readOnlyHint: false,
                destructiveHint: false,
                idempotentHint: false,
                openWorldHint: true,
            },
        },
        async (
            {
                project_id,
                title,
                description,
                status,
                due,
                priority,
                subtasks,
                response_format,
            },
            ctx,
        ) => {
            const userId = actor(ctx);
            if (!userId) return noUser();
            try {
                const created = await insertTasks(userId, project_id, [
                    {
                        title,
                        description: description || undefined,
                        status,
                        due,
                        priority,
                        subtasks: subtasks?.map((subtask) => ({
                            title: subtask.title,
                            description: subtask.description || undefined,
                            status: subtask.status,
                        })),
                    },
                ]);
                if (!created) return noProject();
                refresh();
                const task = created[0];
                const data = { project_id, task };
                const checks = task.subtasks
                    .map((subtask) => `- ${subtask.title} (\`${subtask.id}\`)`)
                    .join('\n');
                const markdown = `Created **${task.title}** (\`${task.id}\`) on project \`${project_id}\`.${checks ? `\n\nSubtasks:\n${checks}` : ''}`;
                return present(data, markdown, response_format);
            } catch (error) {
                console.error(error);
                return fail(
                    'Could not create the task. Check the project id and try again.',
                );
            }
        },
    );

    server.registerTool(
        'applify_create_subtask',
        {
            title: 'Create an Amplify subtask',
            description: `Add one subtask to a task that already exists.

Use this when the prompt adds a step, checklist item, or follow-up under a named task. Call applify_list_tasks first if you do not already have the task id. To create a new task and its checklist together, use applify_create_task instead.

Args:
  - project_id (string): UUID of the board
  - task_id (string): UUID of the parent task
  - title (string): Required
  - description (string, optional)
  - status: open (default), in progress, or done

Returns the new subtask id.`,
            inputSchema: subtaskFields
                .extend({
                    project_id: projectIdField,
                    task_id: taskIdField,
                    response_format: ResponseFormat,
                })
                .strict(),
            outputSchema: z.object({
                project_id: z.string(),
                task_id: z.string(),
                subtask: z.object({ id: z.string(), title: z.string() }),
            }),
            annotations: {
                readOnlyHint: false,
                destructiveHint: false,
                idempotentHint: false,
                openWorldHint: true,
            },
        },
        async (
            {
                project_id,
                task_id,
                title,
                description,
                status,
                response_format,
            },
            ctx,
        ) => {
            const userId = actor(ctx);
            if (!userId) return noUser();
            try {
                const created = await insertSubtask(userId, project_id, task_id, {
                    title,
                    description: description || undefined,
                    status,
                });
                if (!created) {
                    return fail(
                        'Task not found on that project, or this key cannot access it. Call applify_list_tasks with the project id.',
                    );
                }
                refresh();
                const data = { project_id, task_id, subtask: created };
                return present(
                    data,
                    `Created subtask **${created.title}** (\`${created.id}\`) on task \`${task_id}\`.`,
                    response_format,
                );
            } catch (error) {
                console.error(error);
                return fail(
                    'Could not create the subtask. Check the task id and try again.',
                );
            }
        },
    );

    server.registerTool(
        'applify_update_task',
        {
            title: 'Update an Amplify task',
            description: `Change one or more fields on a task that already exists.

Use this when a prompt asks to find a task and update it: move it between columns, mark it done, archive it, assign or unassign it, or edit the title, description, due date, or priority. Call applify_list_tasks first and match the user's words to a task id. Send only the fields that should change. Omitted fields stay as they are.

Assignee accepts a member id, name, or email from that task list. Null or an empty string removes the assignee.

Args:
  - project_id (string): UUID of the board
  - task_id (string): UUID of the task
  - title, description, status, due, priority, assignee: optional. At least one is required
  - status: open, in progress, done, or archived
  - due: YYYY-MM-DD, or null to clear it
  - priority: A to D, or null to clear it

Returns the task after the change, including assignee id and name.

Do not use this to create a task. Use applify_create_task for that.`,
            inputSchema: updateTaskFields,
            outputSchema: z.object({
                project_id: z.string(),
                task: z.object({
                    id: z.string(),
                    title: z.string(),
                    description: z.string().nullable(),
                    status: z.string(),
                    due: z.string().nullable(),
                    priority: z.string().nullable(),
                    assignee_id: z.string().nullable(),
                    assignee_name: z.string().nullable(),
                }),
            }),
            annotations: {
                readOnlyHint: false,
                destructiveHint: false,
                idempotentHint: true,
                openWorldHint: true,
            },
        },
        async (
            {
                project_id,
                task_id,
                title,
                description,
                status,
                due,
                priority,
                assignee,
                response_format,
            },
            ctx,
        ) => {
            const userId = actor(ctx);
            if (!userId) return noUser();
            if (
                title === undefined &&
                description === undefined &&
                status === undefined &&
                due === undefined &&
                priority === undefined &&
                assignee === undefined
            ) {
                return fail(
                    'Nothing to change. Pass status, assignee, title, description, due, or priority.',
                );
            }
            try {
                if (!(await memberCanAccessProject(userId, project_id))) {
                    return noProject();
                }
                let assigneeId: string | null | undefined;
                if (assignee !== undefined) {
                    const cleared = assignee === null || assignee === '';
                    if (cleared) {
                        assigneeId = null;
                    } else {
                        const resolved = await resolveAssignee(project_id, assignee);
                        if ('error' in resolved) {
                            const choices = resolved.matches
                                .map(
                                    (member) =>
                                        `${member.name} (\`${member.id}\`, ${member.email})`,
                                )
                                .join('; ');
                            return fail(
                                resolved.error === 'ambiguous'
                                    ? `More than one member matches "${assignee}". Use an id: ${choices}`
                                    : `No project member matches "${assignee}". Call applify_list_tasks and use a member id, name, or email.`,
                            );
                        }
                        assigneeId = resolved.id;
                    }
                }
                const patched = await patchTask(userId, project_id, task_id, {
                    title,
                    description,
                    status,
                    due: due === '' ? null : due,
                    priority: priority === '' ? null : priority,
                    assigneeId,
                });
                if (patched === 'assignee') {
                    return fail(
                        'Assignee must be someone on this project. Call applify_list_tasks and use a member id.',
                    );
                }
                if (patched === 'not-found') {
                    return fail(
                        'Task not found on that project, or this key cannot access it. Call applify_list_tasks with the project id.',
                    );
                }
                refresh();
                const data = { project_id, task: patched };
                const who = patched.assignee_name
                    ? ` Assigned to ${patched.assignee_name}.`
                    : ' Unassigned.';
                return present(
                    data,
                    `Updated **${patched.title}** (\`${patched.id}\`) — ${patched.status}${patched.priority ? `, priority ${patched.priority}` : ''}${patched.due ? `, due ${patched.due}` : ''}.${who}`,
                    response_format,
                );
            } catch (error) {
                console.error(error);
                return fail(
                    'Could not update the task. Check the task id and try again.',
                );
            }
        },
    );

    server.registerTool(
        'applify_update_subtask',
        {
            title: 'Update an Amplify subtask',
            description: `Change a checklist item on an existing task.

Use this when a prompt updates part of a task's checklist: mark a step done, reopen it, or edit its title. Call applify_list_tasks to get the subtask id. Send only the fields that should change.

Args:
  - project_id, task_id, subtask_id: UUIDs from applify_list_tasks
  - title, description, status: optional. At least one is required
  - status: open, in progress, or done

Returns the checklist item after the change.`,
            inputSchema: updateSubtaskFields,
            outputSchema: z.object({
                project_id: z.string(),
                task_id: z.string(),
                subtask: z.object({
                    id: z.string(),
                    title: z.string(),
                    description: z.string().nullable(),
                    status: z.string(),
                }),
            }),
            annotations: {
                readOnlyHint: false,
                destructiveHint: false,
                idempotentHint: true,
                openWorldHint: true,
            },
        },
        async (
            {
                project_id,
                task_id,
                subtask_id,
                title,
                description,
                status,
                response_format,
            },
            ctx,
        ) => {
            const userId = actor(ctx);
            if (!userId) return noUser();
            if (
                title === undefined &&
                description === undefined &&
                status === undefined
            ) {
                return fail(
                    'Nothing to change. Pass status, title, or description.',
                );
            }
            try {
                const patched = await patchSubtask(
                    userId,
                    project_id,
                    subtask_id,
                    { title, description, status },
                    task_id,
                );
                if (!patched) {
                    return fail(
                        'Subtask not found on that task, or this key cannot access it. Call applify_list_tasks with the project id.',
                    );
                }
                refresh();
                const data = { project_id, task_id, subtask: patched };
                return present(
                    data,
                    `Updated subtask **${patched.title}** (\`${patched.id}\`) — ${patched.status}.`,
                    response_format,
                );
            } catch (error) {
                console.error(error);
                return fail(
                    'Could not update the subtask. Check the subtask id and try again.',
                );
            }
        },
    );
};
