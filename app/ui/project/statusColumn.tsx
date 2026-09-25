'use client';

import { Check } from 'lucide-react';
import { startTransition, useState, type ReactNode } from 'react';
import type { BoardStatus, Task } from '@/app/lib/definitions';
import { moveTask } from '@/app/lib/task.actions';

const dots: Record<BoardStatus, string> = {
    open: 'bg-muted-foreground',
    'in progress': 'bg-chart-3',
    done: 'bg-primary',
};

const dueLabel = (due: string | null) =>
    due ? String(due).slice(0, 10) : null;

export function StatusColumn({
    tasks,
    status,
    projectId,
    onOpen,
    composer,
}: {
    tasks: Task[];
    status: BoardStatus;
    projectId: string;
    onOpen: (taskId: string) => void;
    composer?: ReactNode;
}) {
    const [over, setOver] = useState(false);

    return (
        <section
            onDragOver={(event) => {
                event.preventDefault();
                setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(event) => {
                event.preventDefault();
                setOver(false);
                const taskId = event.dataTransfer.getData('text/plain');
                if (taskId) {
                    startTransition(() => moveTask(projectId, taskId, status));
                }
            }}
            className={`flex min-w-72 flex-1 flex-col gap-3 rounded-xl border p-3 ${
                over
                    ? 'border-primary bg-muted/70'
                    : 'border-transparent bg-muted/40'
            }`}
        >
            <h2 className="flex items-center justify-between gap-2 px-1 font-mono text-sm font-bold capitalize">
                <span className="flex items-center gap-2">
                    <span className={`size-2 rounded-full ${dots[status]}`} />
                    {status}
                </span>
                <span className="text-muted-foreground">{tasks.length}</span>
            </h2>
            {composer}
            {tasks.map((task) => {
                const done = task.status === 'done';
                const due = dueLabel(task.due);
                const checklistDone = task.subtasks.filter(
                    (subtask) => subtask.status === 'done',
                ).length;
                return (
                    <article
                        key={task.id}
                        draggable
                        onDragStart={(event) => {
                            event.dataTransfer.setData('text/plain', task.id);
                            event.dataTransfer.effectAllowed = 'move';
                        }}
                        onClick={() => onOpen(task.id)}
                        className="cursor-grab rounded-lg border border-sidebar-border bg-card p-3 select-none active:cursor-grabbing"
                    >
                        <div className="flex items-start gap-2">
                            <button
                                type="button"
                                role="checkbox"
                                aria-checked={done}
                                aria-label={
                                    done
                                        ? `Mark “${task.title}” as not done`
                                        : `Mark “${task.title}” as done`
                                }
                                onClick={(event) => {
                                    event.stopPropagation();
                                    startTransition(() =>
                                        moveTask(
                                            projectId,
                                            task.id,
                                            done ? 'open' : 'done',
                                        ),
                                    );
                                }}
                                className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border ${
                                    done
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-muted-foreground'
                                }`}
                            >
                                {done && <Check className="size-3" />}
                            </button>
                            <div className="min-w-0">
                                <p
                                    className={`font-medium ${
                                        done
                                            ? 'text-muted-foreground line-through'
                                            : ''
                                    }`}
                                >
                                    {task.title}
                                </p>
                                {task.description && (
                                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                        {task.description}
                                    </p>
                                )}
                                <div className="mt-2 flex items-center gap-3 text-xs">
                                    {due && (
                                        <span className="text-destructive">
                                            {due}
                                        </span>
                                    )}
                                    {task.subtasks.length > 0 && (
                                        <span className="text-muted-foreground">
                                            {checklistDone}/{task.subtasks.length}
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        draggable={false}
                                        className="text-muted-foreground hover:text-foreground"
                                        onMouseDown={(event) =>
                                            event.stopPropagation()
                                        }
                                        onClick={(event) => {
                                            event.stopPropagation();
                                            startTransition(() =>
                                                moveTask(
                                                    projectId,
                                                    task.id,
                                                    'archived',
                                                ),
                                            );
                                        }}
                                    >
                                        Archive
                                    </button>
                                </div>
                            </div>
                        </div>
                    </article>
                );
            })}
            {tasks.length === 0 && (
                <p className="rounded-lg border border-dashed border-sidebar-border px-3 py-6 text-center text-sm text-muted-foreground">
                    No tasks
                </p>
            )}
        </section>
    );
}
