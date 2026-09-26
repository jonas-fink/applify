'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/app/ui/button';
import type {
    BoardStatus,
    Member,
    MemberRole,
    ProjectFile,
    Task,
} from '@/app/lib/definitions';
import { moveTask } from '@/app/lib/task.actions';
import { TaskPanel } from './taskPanel';

const dueLabel = (due: string | null) =>
    due ? String(due).slice(0, 10) : null;

export function ArchiveList({
    projectId,
    tasks,
    files,
    members,
    viewerId,
    viewerRole,
}: {
    projectId: string;
    tasks: Task[];
    files: ProjectFile[];
    members: Member[];
    viewerId: string;
    viewerRole: MemberRole;
}) {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const archived = tasks.filter((task) => task.status === 'archived');
    const selected = archived.find((task) => task.id === selectedId) ?? null;
    const who = members.map((member) => member.name).join(', ');

    if (archived.length === 0) {
        return (
            <p className="text-sm text-muted-foreground">
                No archived tasks. Archiving a card takes it off the board
                and keeps its checklist here.
            </p>
        );
    }

    return (
        <>
            <ul className="flex flex-col gap-3">
                {archived.map((task) => (
                    <li
                        key={task.id}
                        className="rounded-xl border border-border bg-card p-4"
                    >
                        <button
                            type="button"
                            onClick={() => setSelectedId(task.id)}
                            className="block w-full text-left"
                        >
                            <p className="font-medium">{task.title}</p>
                            {task.description && (
                                <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">
                                    {task.description}
                                </p>
                            )}
                            <p className="mt-2 text-xs text-muted-foreground">
                                {dueLabel(task.due)
                                    ? `Due ${dueLabel(task.due)} · `
                                    : ''}
                                {task.assignee_name
                                    ? `Assigned to ${task.assignee_name} · `
                                    : ''}
                                Can open: {who}
                            </p>
                        </button>
                        <RestoreControl projectId={projectId} taskId={task.id} />
                    </li>
                ))}
            </ul>
            {selected && (
                <TaskPanel
                    key={selected.id}
                    projectId={projectId}
                    task={selected}
                    files={files}
                    members={members}
                    viewerId={viewerId}
                    viewerRole={viewerRole}
                    onClose={() => setSelectedId(null)}
                />
            )}
        </>
    );
}

function RestoreControl({
    projectId,
    taskId,
}: {
    projectId: string;
    taskId: string;
}) {
    const [status, setStatus] = useState<BoardStatus>('open');
    const [pending, startTransition] = useTransition();

    return (
        <form
            className="mt-3 flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
                event.preventDefault();
                startTransition(() => moveTask(projectId, taskId, status));
            }}
        >
            <label className="text-xs text-muted-foreground">
                Restore to
                <select
                    value={status}
                    onChange={(event) =>
                        setStatus(event.target.value as BoardStatus)
                    }
                    className="ml-2 rounded-lg border border-border bg-card px-2 py-1 text-sm text-foreground"
                >
                    <option value="open">Open</option>
                    <option value="in progress">In progress</option>
                    <option value="done">Done</option>
                </select>
            </label>
            <Button type="submit" size="sm" variant="secondary" disabled={pending}>
                {pending ? 'Restoring…' : 'Restore'}
            </Button>
        </form>
    );
}
