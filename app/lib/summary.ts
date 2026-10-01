import type { Status, Task } from './definitions';

export type TaskBrief = {
    id: string;
    title: string;
    description: string | null;
    status: Status;
    due: string | null;
    updatedAt: string;
};

export type TaskSummary = {
    done: {
        completed: TaskBrief[];
        archived: TaskBrief[];
    };
    current: {
        inProgress: {
            count: number;
            titles: string[];
        };
        split: {
            open: number;
            inProgress: number;
            done: number;
            archived: number;
        };
    };
    needsDoing: {
        tasks: {
            id: string;
            title: string;
            description: string | null;
            due: string | null;
        }[];
    };
    summary: {
        totals: {
            open: number;
            inProgress: number;
            done: number;
            archived: number;
            all: number;
        };
        overdueOpen: {
            id: string;
            title: string;
            due: string;
        }[];
        recentlyCompleted: {
            windowDays: number;
            tasks: {
                id: string;
                title: string;
                status: Status;
                updatedAt: string;
            }[];
        };
    };
};

const RECENT_DAYS = 14;

const dateOnly = (value: string | null) =>
    value ? String(value).slice(0, 10) : null;

const localToday = (now: Date) => {
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
};

const brief = (task: Task): TaskBrief => ({
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    due: dateOnly(task.due),
    updatedAt: String(task.updated_at),
});

const byUpdatedDesc = (a: Task, b: Task) =>
    String(b.updated_at).localeCompare(String(a.updated_at));

export const buildTaskSummary = (
    tasks: Task[],
    now = new Date(),
): TaskSummary => {
    const open = tasks.filter((task) => task.status === 'open');
    const inProgress = tasks.filter((task) => task.status === 'in progress');
    const done = tasks.filter((task) => task.status === 'done').sort(byUpdatedDesc);
    const archived = tasks
        .filter((task) => task.status === 'archived')
        .sort(byUpdatedDesc);
    const today = localToday(now);
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - RECENT_DAYS);

    const overdueOpen = open.flatMap((task) => {
        const due = dateOnly(task.due);
        if (!due || due >= today) return [];
        return [{ id: task.id, title: task.title, due }];
    });

    const recentlyCompleted = [...done, ...archived]
        .filter((task) => new Date(task.updated_at) >= cutoff)
        .sort(byUpdatedDesc)
        .map((task) => ({
            id: task.id,
            title: task.title,
            status: task.status,
            updatedAt: String(task.updated_at),
        }));

    return {
        done: {
            completed: done.map(brief),
            archived: archived.map(brief),
        },
        current: {
            inProgress: {
                count: inProgress.length,
                titles: inProgress.map((task) => task.title),
            },
            split: {
                open: open.length,
                inProgress: inProgress.length,
                done: done.length,
                archived: archived.length,
            },
        },
        needsDoing: {
            tasks: open.map((task) => ({
                id: task.id,
                title: task.title,
                description: task.description,
                due: dateOnly(task.due),
            })),
        },
        summary: {
            totals: {
                open: open.length,
                inProgress: inProgress.length,
                done: done.length,
                archived: archived.length,
                all: tasks.length,
            },
            overdueOpen,
            recentlyCompleted: {
                windowDays: RECENT_DAYS,
                tasks: recentlyCompleted,
            },
        },
    };
};

const describeTask = (task: Task, overdueIds: Set<string>) => ({
    title: task.title,
    description: task.description,
    status: task.status,
    due: dateOnly(task.due),
    assignee: task.assignee_name,
    overdue: overdueIds.has(task.id),
    subtasks: (task.subtasks ?? []).map((subtask) => ({
        title: subtask.title,
        description: subtask.description,
        status: subtask.status,
    })),
});

export const narrateSummary = async (
    project: { title: string; description: string | null },
    tasks: Task[],
    summary: TaskSummary,
): Promise<string> => {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
        throw new Error('Add GEMINI_API_KEY to write this summary.');
    }

    const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
    const overdueIds = new Set(
        summary.summary.overdueOpen.map((task) => task.id),
    );
    const described = tasks.map((task) => describeTask(task, overdueIds));
    const promptPayload = {
        projectDescription: project.description,
        done: described.filter((task) => task.status === 'done'),
        archived: described.filter((task) => task.status === 'archived'),
        inProgress: described.filter((task) => task.status === 'in progress'),
        open: described.filter((task) => task.status === 'open'),
    };

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': key,
            },
            signal: AbortSignal.timeout(45_000),
            body: JSON.stringify({
                contents: [
                    {
                        parts: [
                            {
                                text: [
                                    `Write a briefing for members of the project "${project.title}".`,
                                    'The JSON is every task retrieved for this project, including full descriptions, assignees, and subtasks.',
                                    'Cover every task. Do not skip any, and do not invent tasks, people, dates, or outcomes.',
                                    'Say what the work is about, using the descriptions and subtasks. Titles and status counts are not enough.',
                                    'Write in plain prose with these sections, separated by a blank line: Done, Archived, In progress, Still to do, Overdue.',
                                    'If a section has no tasks, say so in one sentence.',
                                    'A member who has not opened the board should understand the work from this briefing.',
                                    JSON.stringify(promptPayload),
                                ].join('\n'),
                            },
                        ],
                    },
                ],
                generationConfig: {
                    maxOutputTokens: 8192,
                    thinkingConfig: {
                        thinkingLevel: 'low',
                    },
                },
            }),
        },
    );

    if (!response.ok) {
        const failure = (await response.json().catch(() => null)) as {
            error?: { message?: string };
        } | null;
        const detail = failure?.error?.message;
        throw new Error(
            detail
                ? `Gemini request failed (${response.status}): ${detail}`
                : `Gemini request failed (${response.status}).`,
        );
    }

    const data = (await response.json()) as {
        candidates?: {
            finishReason?: string;
            content?: { parts?: { text?: string; thought?: boolean }[] };
        }[];
    };
    const candidate = data.candidates?.[0];
    const narrative = candidate?.content?.parts
        ?.filter((part) => part.thought !== true)
        .map((part) => part.text ?? '')
        .join('')
        .trim();

    if (candidate?.finishReason === 'MAX_TOKENS') {
        throw new Error('The summary was cut off before it finished.');
    }

    if (!narrative) {
        throw new Error('Gemini returned an empty summary.');
    }

    return narrative;
};
