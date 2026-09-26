'use client';

import clsx from 'clsx';
import { Archive, Check, Clock, Paperclip } from 'lucide-react';
import { startTransition, useState, type ReactNode } from 'react';
import type { BoardStatus, ProjectFile, Task } from '@/app/lib/definitions';
import { moveTask } from '@/app/lib/task.actions';
import { formatDue } from '@/app/ui/due';

const dots: Record<BoardStatus, string> = {
    open: 'bg-status-open',
    'in progress': 'bg-status-progress',
    done: 'bg-status-done',
};

export function StatusColumn({
    tasks,
    files = [],
    status,
    projectId,
    onOpen,
    composer,
}: {
    tasks: Task[];
    files?: ProjectFile[];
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
            className="flex min-w-68 flex-1 flex-col gap-2.5"
        >
            <div className="flex items-center gap-2 px-1 pb-0.5">
                <span className={`size-1.75 rounded-full ${dots[status]}`} />
                <h2 className="text-[0.78125rem] font-semibold capitalize">
                    {status}
                </h2>
                <span className="font-mono text-[0.71875rem] text-muted-foreground">
                    {tasks.length}
                </span>
            </div>

            {composer}

            {tasks.map((task) => {
                const done = task.status === 'done';
                const due = formatDue(task.due);
                const checklistDone = task.subtasks.filter(
                    (subtask) => subtask.status === 'done',
                ).length;
                const attachments = files.filter(
                    (file) => file.task_id === task.id,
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
                        className={clsx(
                            'group cursor-grab rounded-xl border p-3 transition-colors select-none active:cursor-grabbing',
                            done
                                ? 'border-sidebar-border bg-card/60'
                                : 'border-border bg-card hover:border-primary/50',
                        )}
                    >
                        <div className="flex items-start gap-2.5">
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
                                className={clsx(
                                    'mt-px flex size-3.75 shrink-0 items-center justify-center rounded-sm border-[1.5px]',
                                    done
                                        ? 'border-status-done bg-status-done text-background'
                                        : 'border-muted-foreground',
                                )}
                            >
                                {done && (
                                    <Check className="size-2.5" strokeWidth={3.5} />
                                )}
                            </button>

                            <div className="min-w-0 flex-1">
                                <p
                                    className={clsx(
                                        'text-[0.84375rem] leading-snug font-medium',
                                        done &&
                                            'text-muted-foreground line-through',
                                    )}
                                >
                                    {task.title}
                                </p>
                                {task.description && !done && (
                                    <p className="mt-1.25 line-clamp-2 text-[0.78125rem] leading-snug text-muted-foreground">
                                        {task.description}
                                    </p>
                                )}
                                <div className="mt-2.5 flex items-center gap-2">
                                    {due &&
                                        (due.overdue && !done ? (
                                            <span className="flex h-4.75 items-center gap-1 rounded-md bg-destructive/12 px-1.5 font-mono text-[0.65625rem] text-destructive">
                                                <Clock className="size-2.5" />
                                                {due.label}
                                            </span>
                                        ) : (
                                            <span className="font-mono text-[0.65625rem] text-muted-foreground">
                                                {due.label}
                                            </span>
                                        ))}
                                    {task.subtasks.length > 0 && (
                                        <span className="font-mono text-[0.65625rem] text-muted-foreground">
                                            {checklistDone}/
                                            {task.subtasks.length}
                                        </span>
                                    )}
                                    {attachments > 0 && (
                                        <span className="flex items-center gap-0.5 font-mono text-[0.65625rem] text-muted-foreground">
                                            <Paperclip className="size-2.5" />
                                            {attachments}
                                        </span>
                                    )}
                                    {task.assignee_name && (
                                        <span className="max-w-24 truncate text-[0.65625rem] text-muted-foreground">
                                            {task.assignee_name}
                                        </span>
                                    )}
                                    <button
                                        type="button"
                                        draggable={false}
                                        aria-label={`Archive “${task.title}”`}
                                        className="ml-auto flex size-5 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100"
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
                                        <Archive className="size-3.25" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </article>
                );
            })}

            {over ? (
                <p className="flex h-13 items-center justify-center rounded-xl border-[1.5px] border-dashed border-primary bg-primary/7 text-xs font-medium text-primary">
                    Drop to move here
                </p>
            ) : (
                tasks.length === 0 &&
                !composer && (
                    <p className="rounded-xl border border-dashed border-sidebar-border px-3 py-6 text-center text-[0.8125rem] text-muted-foreground">
                        No tasks
                    </p>
                )
            )}
        </section>
    );
}
