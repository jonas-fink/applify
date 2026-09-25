'use client';

import { useActionState, useEffect, useRef } from 'react';
import { Button } from '@/app/ui/button';
import { createTask } from '@/app/lib/task.actions';
import type { ProjectState } from '@/app/lib/schemas';

const fieldClass =
    'w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export function AddTask({ projectId }: { projectId: string }) {
    const formRef = useRef<HTMLFormElement>(null);
    const action = createTask.bind(null, projectId);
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
        <form ref={formRef} action={formAction} className="flex flex-col gap-2">
            <input type="hidden" name="status" value="open" />
            <input
                name="title"
                required
                placeholder="Task title"
                aria-label="Task title"
                className={fieldClass}
            />
            <input
                name="description"
                placeholder="Description (optional)"
                aria-label="Task description"
                className={fieldClass}
            />
            <Button type="submit" size="sm" disabled={pending}>
                {pending ? 'Adding…' : 'Add task'}
            </Button>
            <FormError state={state} />
        </form>
    );
}

function FormError({ state }: { state: ProjectState }) {
    const detail = state.errors?.title?.[0];
    if (!state.message && !detail) return null;
    return (
        <p className="text-sm text-destructive">
            {state.message}
            {detail ? ` ${detail}` : ''}
        </p>
    );
}
