'use client';

import { Pencil, Save, Trash2, X } from 'lucide-react';
import {
    useActionState,
    useEffect,
    useId,
    useRef,
    useState,
} from 'react';
import { Button } from '@/app/ui/button';
import type { Project } from '@/app/lib/definitions';
import { deleteProject, updateProject } from '@/app/lib/project.actions';
import { fieldClass } from '@/app/ui/due';

export function ProjectEditor({ project }: { project: Project }) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button
                type="button"
                variant="outline"
                aria-haspopup="dialog"
                onClick={() => setOpen(true)}
            >
                <Pencil data-icon="inline-start" />
                Edit
            </Button>
            {open && (
                <dialog
                    ref={(dialog) => {
                        if (dialog && !dialog.open) dialog.showModal();
                    }}
                    onClose={() => setOpen(false)}
                    onClick={(event) => {
                        // Click on the backdrop closes it.
                        if (event.target === event.currentTarget) {
                            event.currentTarget.close();
                        }
                    }}
                    aria-labelledby="project-editor-title"
                    className="m-auto max-h-[90vh] w-[min(40rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-border bg-popover p-5 text-popover-foreground shadow-lg backdrop:bg-black/60"
                >
                    <div className="flex items-center justify-between gap-3">
                        <h2
                            id="project-editor-title"
                            className="text-[1.0625rem] font-semibold tracking-tight"
                        >
                            Edit project
                        </h2>
                        <form method="dialog">
                            <Button
                                type="submit"
                                size="icon-sm"
                                variant="ghost"
                                aria-label="Close"
                            >
                                <X />
                            </Button>
                        </form>
                    </div>
                    <EditorForms
                        project={project}
                        onSaved={() => setOpen(false)}
                    />
                </dialog>
            )}
        </>
    );
}

function EditorForms({
    project,
    onSaved,
}: {
    project: Project;
    onSaved: () => void;
}) {
    const update = updateProject.bind(null, project.id);
    const [state, formAction, pending] = useActionState(update, {});
    const remove = deleteProject.bind(null, project.id);
    const [deleteState, deleteAction, deletePending] = useActionState(
        remove,
        {},
    );
    const due = project.due ? String(project.due).slice(0, 10) : '';
    const wasPending = useRef(false);
    const formId = useId();

    // updateProject redirects back to this page, so close on success.
    useEffect(() => {
        if (wasPending.current && !pending && !state.message) onSaved();
        wasPending.current = pending;
    }, [pending, state, onSaved]);

    return (
        <div className="mt-4 grid gap-6 border-t border-sidebar-border pt-4">
            <form
                id={formId}
                action={formAction}
                className="grid gap-3 sm:grid-cols-2"
            >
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
            </form>
            <div className="grid gap-2">
                {/* Save submits the edit form above through the form attribute,
                    so both buttons can share one row. */}
                <div className="grid grid-cols-2 gap-2">
                    <form
                        action={deleteAction}
                        onSubmit={(event) => {
                            if (
                                !confirm(
                                    'Delete this project and all of its tasks?',
                                )
                            ) {
                                event.preventDefault();
                            }
                        }}
                    >
                        <Button
                            type="submit"
                            variant="destructive"
                            size="lg"
                            disabled={deletePending}
                            className="w-full"
                        >
                            <Trash2 data-icon="inline-start" />
                            {deletePending ? 'Deleting…' : 'Delete'}
                        </Button>
                    </form>
                    <Button
                        type="submit"
                        form={formId}
                        size="lg"
                        disabled={pending}
                        className="w-full"
                    >
                        <Save data-icon="inline-start" />
                        {pending ? 'Saving…' : 'Save'}
                    </Button>
                </div>
                {state.message && (
                    <p className="text-sm text-destructive">{state.message}</p>
                )}
                {deleteState.message && (
                    <p className="text-sm text-destructive">
                        {deleteState.message}
                    </p>
                )}
            </div>
        </div>
    );
}
