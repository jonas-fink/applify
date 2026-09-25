'use client';

import { useActionState } from 'react';
import { Button } from '@/app/ui/button';
import type { Project } from '@/app/lib/definitions';
import { deleteProject, updateProject } from '@/app/lib/project.actions';
import { fieldClass } from '@/app/ui/due';

export function ProjectEditor({ project }: { project: Project }) {
    const update = updateProject.bind(null, project.id);
    const [state, formAction, pending] = useActionState(update, {});
    const remove = deleteProject.bind(null, project.id);
    const [deleteState, deleteAction, deletePending] = useActionState(
        remove,
        {},
    );
    const due = project.due ? String(project.due).slice(0, 10) : '';

    return (
        <div className="mt-4 grid gap-6 border-t border-sidebar-border pt-4 lg:grid-cols-[minmax(0,1fr)_auto]">
            <form action={formAction} className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm sm:col-span-2">
                    <span className="mb-1.5 block text-[0.6875rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                        Title
                    </span>
                    <input
                        name="title"
                        required
                        maxLength={100}
                        defaultValue={project.title}
                        className={fieldClass}
                    />
                </label>
                <label className="block text-sm sm:col-span-2">
                    <span className="mb-1.5 block text-[0.6875rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                        Description
                    </span>
                    <textarea
                        name="description"
                        rows={3}
                        defaultValue={project.description ?? ''}
                        className={fieldClass}
                    />
                </label>
                <label className="block text-sm">
                    <span className="mb-1.5 block text-[0.6875rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                        Status
                    </span>
                    <select
                        name="status"
                        defaultValue={project.status}
                        className={fieldClass}
                    >
                        <option value="open">Open</option>
                        <option value="in progress">In progress</option>
                        <option value="done">Done</option>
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
                <div className="sm:col-span-2">
                    <Button type="submit" disabled={pending}>
                        {pending ? 'Saving…' : 'Save project'}
                    </Button>
                    {state.message && (
                        <p className="mt-2 text-sm text-destructive">
                            {state.message}
                        </p>
                    )}
                </div>
            </form>
            <form
                action={deleteAction}
                onSubmit={(event) => {
                    if (!confirm('Delete this project and all of its tasks?')) {
                        event.preventDefault();
                    }
                }}
            >
                <Button
                    type="submit"
                    variant="destructive"
                    disabled={deletePending}
                >
                    Delete project
                </Button>
                {deleteState.message && (
                    <p className="mt-2 text-sm text-destructive">
                        {deleteState.message}
                    </p>
                )}
            </form>
        </div>
    );
}
