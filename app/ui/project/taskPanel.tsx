'use client';

import { Check, Plus, Save, Trash2, X } from 'lucide-react';
import { useActionState, useEffect, useRef, useTransition } from 'react';
import { Button } from '@/app/ui/button';
import {
    PRIORITIES,
    type Member,
    type MemberRole,
    type ProjectFile,
    type Task,
} from '@/app/lib/definitions';
import { ProjectFiles } from './projectFiles';
import type { ProjectState } from '@/app/lib/schemas';
import { deleteTask, updateTask } from '@/app/lib/task.actions';
import { fieldClass } from '@/app/ui/due';
import {
    createSubTask,
    deleteSubTask,
    toggleSubTask,
} from '@/app/lib/subtask.actions';

export function TaskPanel({
    projectId,
    task,
    files,
    members,
    viewerId,
    viewerRole,
    onClose,
}: {
    projectId: string;
    task: Task;
    files: ProjectFile[];
    members: Member[];
    viewerId: string;
    viewerRole: MemberRole;
    onClose: () => void;
}) {
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <>
            <button
                type="button"
                aria-label="Close task"
                className="fixed inset-0 z-40 bg-black/50"
                onClick={onClose}
            />
            <aside
                role="dialog"
                aria-modal="true"
                aria-labelledby="task-panel-title"
                className="fixed inset-y-0 right-0 z-50 flex w-full max-w-96 flex-col border-l border-sidebar-border bg-sidebar shadow-2xl"
            >
                <div className="flex items-start justify-between gap-3 border-b border-sidebar-border px-5 py-4">
                    <h2
                        id="task-panel-title"
                        className="text-[1.0625rem] leading-snug font-semibold tracking-tight"
                    >
                        {task.title}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>
                <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
                    <EditTaskForm
                        key={task.updated_at}
                        projectId={projectId}
                        task={task}
                        members={members}
                    />
                    <section className="space-y-3">
                        <h3 className="text-[0.6875rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                            Files
                        </h3>
                        <ProjectFiles
                            projectId={projectId}
                            files={files}
                            viewerId={viewerId}
                            viewerRole={viewerRole}
                            taskId={task.id}
                        />
                    </section>
                    <Checklist projectId={projectId} task={task} />
                    <DeleteTaskForm projectId={projectId} taskId={task.id} />
                </div>
            </aside>
        </>
    );
}

function EditTaskForm({
    projectId,
    task,
    members,
}: {
    projectId: string;
    task: Task;
    members: Member[];
}) {
    const action = updateTask.bind(null, projectId, task.id);
    const [state, formAction, pending] = useActionState(action, {});
    const due = task.due ? String(task.due).slice(0, 10) : '';

    return (
        <form action={formAction} className="space-y-3">
            <label className="block text-sm">
                <span className="mb-1.5 block text-[0.6875rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Title
                </span>
                <input
                    name="title"
                    required
                    defaultValue={task.title}
                    autoFocus
                    className={fieldClass}
                />
            </label>
            <label className="block text-sm">
                <span className="mb-1.5 block text-[0.6875rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Description
                </span>
                <textarea
                    name="description"
                    rows={4}
                    defaultValue={task.description ?? ''}
                    className={fieldClass}
                />
            </label>
            <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm">
                    <span className="mb-1.5 block text-[0.6875rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                        Status
                    </span>
                    <select
                        name="status"
                        defaultValue={task.status}
                        className={fieldClass}
                    >
                        <option value="open">Open</option>
                        <option value="in progress">In progress</option>
                        <option value="done">Done</option>
                        <option value="archived">Archived</option>
                    </select>
                </label>
                <label className="block text-sm">
                    <span className="mb-1.5 block text-[0.6875rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                        Due
                    </span>
                    <input
                        name="due"
                        type="date"
                        defaultValue={due}
                        className={fieldClass}
                    />
                </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm">
                    <span className="mb-1.5 block text-[0.6875rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                        Assignee
                    </span>
                    <select
                        name="assignee"
                        defaultValue={task.assignee_id ?? ''}
                        className={fieldClass}
                    >
                        <option value="">Unassigned</option>
                        {members.map((member) => (
                            <option key={member.id} value={member.id}>
                                {member.name}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="block text-sm">
                    <span className="mb-1.5 block text-[0.6875rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                        Priority
                    </span>
                    <select
                        name="priority"
                        defaultValue={task.priority ?? ''}
                        className={fieldClass}
                    >
                        <option value="">None</option>
                        {PRIORITIES.map((priority) => (
                            <option key={priority} value={priority}>
                                {priority}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            <Button type="submit" disabled={pending}>
                <Save data-icon="inline-start" />
                {pending ? 'Saving…' : 'Save'}
            </Button>
            <FormError state={state} />
        </form>
    );
}

function Checklist({ projectId, task }: { projectId: string; task: Task }) {
    const [pending, startTransition] = useTransition();

    return (
        <section className="space-y-3">
            <div className="flex items-baseline justify-between">
                <h3 className="text-[0.6875rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    Checklist
                </h3>
                {task.subtasks.length > 0 && (
                    <span className="font-mono text-[0.71875rem] text-muted-foreground">
                        {task.subtasks.filter((s) => s.status === 'done').length}/
                        {task.subtasks.length}
                    </span>
                )}
            </div>
            {task.subtasks.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    No checklist items yet.
                </p>
            ) : (
                <ul className="space-y-2">
                    {task.subtasks.map((subtask) => {
                        const done = subtask.status === 'done';
                        return (
                            <li
                                key={subtask.id}
                                className="flex items-start gap-2"
                            >
                                <button
                                    type="button"
                                    role="checkbox"
                                    aria-checked={done}
                                    aria-label={
                                        done
                                            ? `Mark “${subtask.title}” as not done`
                                            : `Mark “${subtask.title}” as done`
                                    }
                                    disabled={pending}
                                    onClick={() =>
                                        startTransition(() =>
                                            toggleSubTask(
                                                projectId,
                                                subtask.id,
                                                done ? 'open' : 'done',
                                            ),
                                        )
                                    }
                                    className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm border-[1.5px] ${
                                        done
                                            ? 'border-status-done bg-status-done text-background'
                                            : 'border-muted-foreground'
                                    }`}
                                >
                                    {done && (
                                        <Check
                                            className="size-2.5"
                                            strokeWidth={3.5}
                                        />
                                    )}
                                </button>
                                <span
                                    className={`min-w-0 flex-1 text-sm ${
                                        done
                                            ? 'text-muted-foreground line-through'
                                            : ''
                                    }`}
                                >
                                    {subtask.title}
                                </span>
                                <button
                                    type="button"
                                    className="text-xs text-muted-foreground hover:text-destructive"
                                    onClick={() =>
                                        startTransition(() => {
                                            void deleteSubTask(
                                                projectId,
                                                subtask.id,
                                            );
                                        })
                                    }
                                >
                                    Remove
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
            <AddChecklistItem projectId={projectId} taskId={task.id} />
        </section>
    );
}

function AddChecklistItem({
    projectId,
    taskId,
}: {
    projectId: string;
    taskId: string;
}) {
    const formRef = useRef<HTMLFormElement>(null);
    const action = createSubTask.bind(null, projectId, taskId);
    const [state, formAction, pending] = useActionState(action, {});
    const wasPending = useRef(false);

    useEffect(() => {
        if (
            wasPending.current &&
            !pending &&
            !state.message &&
            !state.errors
        ) {
            formRef.current?.reset();
        }
        wasPending.current = pending;
    }, [pending, state]);

    return (
        <form ref={formRef} action={formAction} className="space-y-2">
            <div className="flex gap-2">
                <input type="hidden" name="status" value="open" />
                <input
                    name="title"
                    required
                    placeholder="Add a checklist item"
                    aria-label="Checklist item"
                    className={`${fieldClass} min-w-0 flex-1`}
                />
                <Button
                    type="submit"
                    size="icon"
                    disabled={pending}
                    aria-label="Add checklist item"
                >
                    <Plus />
                </Button>
            </div>
            <FormError state={state} />
        </form>
    );
}

function DeleteTaskForm({
    projectId,
    taskId,
}: {
    projectId: string;
    taskId: string;
}) {
    const action = deleteTask.bind(null, projectId, taskId);
    const [state, formAction, pending] = useActionState(action, {});

    return (
        <form
            action={formAction}
            onSubmit={(event) => {
                if (!confirm('Delete this task?')) event.preventDefault();
            }}
        >
            <Button type="submit" variant="destructive" disabled={pending}>
                <Trash2 className="size-4" />
                Delete task
            </Button>
            {state.message && (
                <p className="mt-2 text-sm text-destructive">{state.message}</p>
            )}
        </form>
    );
}

function FormError({ state }: { state: ProjectState }) {
    const detail =
        state.errors?.title?.[0] ??
        state.errors?.status?.[0] ??
        state.errors?.due?.[0];
    if (!state.message && !detail) return null;
    return (
        <p className="text-sm text-destructive">
            {state.message}
            {detail ? ` ${detail}` : ''}
        </p>
    );
}
