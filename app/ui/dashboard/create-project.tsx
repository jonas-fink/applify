'use client';

import { useActionState } from 'react';
import { Button } from '@/app/ui/button';
import { createProject } from '@/app/lib/project.actions';

const fieldClass =
    'w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export function CreateProject() {
    const [state, formAction, pending] = useActionState(createProject, {});

    return (
        <form
            action={formAction}
            className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_11rem_auto] lg:items-end"
        >
            <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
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
            <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                    Description
                </span>
                <input
                    name="description"
                    placeholder="Optional"
                    className={fieldClass}
                />
            </label>
            <label className="block text-sm">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                    Due
                </span>
                <input name="due" type="date" className={fieldClass} />
            </label>
            <input type="hidden" name="status" value="open" />
            <Button type="submit" disabled={pending}>
                {pending ? 'Creating…' : 'Create project'}
            </Button>
            {state.message && (
                <p className="text-sm text-destructive sm:col-span-2 lg:col-span-4">
                    {state.message}
                    {state.errors?.title?.[0] ? ` ${state.errors.title[0]}` : ''}
                </p>
            )}
        </form>
    );
}
