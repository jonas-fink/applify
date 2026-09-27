'use client';

import { useActionState, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/app/ui/button';
import { fieldClass } from '@/app/ui/due';
import { createProject } from '@/app/lib/project.actions';

export function CreateProject() {
    const [open, setOpen] = useState(false);
    const [state, formAction, pending] = useActionState(createProject, {});

    return (
        <div className="relative w-full md:w-auto">
            <Button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="w-full md:w-auto"
            >
                <Plus className="size-4" />
                New project
            </Button>

            {open && (
                // ponytail: stays open after a successful create; the revalidate
                // repaints the list behind it. Close it on success if that nags.
                <form
                    action={formAction}
                    className="absolute top-11 right-0 left-0 z-30 flex w-full flex-col gap-3 rounded-xl border border-border bg-popover p-4 shadow-xl md:right-auto md:w-84 md:max-w-[calc(100vw-3rem)]"
                >
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold">New project</h2>
                        <button
                            type="button"
                            aria-label="Close"
                            onClick={() => setOpen(false)}
                            className="flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                            <X className="size-3.5" />
                        </button>
                    </div>

                    <label className="flex flex-col gap-1.5">
                        <span className="text-[0.8125rem] font-medium">
                            Title
                        </span>
                        <input
                            name="title"
                            required
                            maxLength={100}
                            placeholder="Website launch"
                            className={fieldClass}
                        />
                    </label>

                    <label className="flex flex-col gap-1.5">
                        <span className="text-[0.8125rem] font-medium">
                            Description
                        </span>
                        <input
                            name="description"
                            placeholder="Optional"
                            className={fieldClass}
                        />
                    </label>

                    <label className="flex flex-col gap-1.5">
                        <span className="text-[0.8125rem] font-medium">
                            Due
                        </span>
                        <input name="due" type="date" className={fieldClass} />
                    </label>

                    <input type="hidden" name="status" value="open" />

                    <Button type="submit" className="mt-1" disabled={pending}>
                        {pending ? 'Creating…' : 'Create project'}
                    </Button>

                    {state.message && (
                        <p className="text-[0.8125rem] text-destructive">
                            {state.message}
                            {state.errors?.title?.[0]
                                ? ` ${state.errors.title[0]}`
                                : ''}
                        </p>
                    )}
                </form>
            )}
        </div>
    );
}
