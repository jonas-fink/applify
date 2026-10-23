'use client';

import { Plus } from 'lucide-react';
import { useActionState, useEffect, useRef } from 'react';
import { Button } from '@/app/ui/button';
import { createTask } from '@/app/lib/task.actions';
import type { ProjectState } from '@/app/lib/schemas';
import { fieldClass } from '@/app/ui/due';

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
            <div className="flex gap-2">
                <input
                    name="title"
                    required
                    placeholder="Task title"
                    aria-label="Task title"
                    className={`${fieldClass} min-w-0 flex-1`}
                />
                <Button
                    type="submit"
                    size="icon"
                    disabled={pending}
                    aria-label="Add task"
                >
                    <Plus />
                </Button>
            </div>
            <input
                name="description"
                placeholder="Description (optional)"
                aria-label="Task description"
                className={fieldClass}
            />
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
