'use client';

import Link from 'next/link';
import { Button } from './button';
import { fieldClass } from '@/app/ui/due';
import { useActionState } from 'react';
import { ArrowRight, CircleAlert } from 'lucide-react';
import { registerAction } from '../lib/actions';

export default function SignUpForm({ callbackUrl }: { callbackUrl: string }) {
    const [state, formAction, isPending] = useActionState(
        registerAction,
        undefined,
    );
    const joining = callbackUrl.startsWith('/invite/');

    return (
        <form action={formAction}>
            <h1 className="text-[1.75rem] font-semibold tracking-tight">
                Create your account
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
                Takes about twenty seconds.
            </p>

            <div className="mt-8 flex flex-col gap-4.5">
                <label className="flex flex-col gap-1.5">
                    <span className="text-[0.8125rem] font-medium">Name</span>
                    <input
                        className={fieldClass}
                        type="text"
                        name="name"
                        placeholder="Jonas Weber"
                        autoComplete="name"
                        required
                    />
                </label>

                <label className="flex flex-col gap-1.5">
                    <span className="text-[0.8125rem] font-medium">Email</span>
                    <input
                        className={fieldClass}
                        type="email"
                        name="email"
                        placeholder="john@example.com"
                        autoComplete="email"
                        required
                    />
                </label>

                <label className="flex flex-col gap-1.5">
                    <span className="text-[0.8125rem] font-medium">
                        Password
                    </span>
                    <input
                        className={fieldClass}
                        name="password"
                        type="password"
                        placeholder="••••••••"
                        autoComplete="new-password"
                        required
                        minLength={8}
                    />
                    <span className="text-xs text-muted-foreground">
                        At least 8 characters.
                    </span>
                </label>

                <input type="hidden" name="redirectTo" value={callbackUrl} />

                <Button
                    type="submit"
                    size="lg"
                    className="mt-1 w-full"
                    disabled={isPending}
                >
                    {isPending
                        ? 'Creating…'
                        : joining
                          ? 'Create account and join'
                          : 'Create account'}
                    <ArrowRight className="size-4" />
                </Button>
            </div>

            <div aria-live="polite" aria-atomic="true">
                {state?.error && (
                    <p className="mt-4 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-[0.8125rem] leading-snug text-destructive">
                        <CircleAlert className="mt-px size-4 shrink-0" />
                        {state.error}
                    </p>
                )}
            </div>

            <p className="mt-7 border-t border-border pt-7 text-[0.8125rem] text-muted-foreground">
                Already have an account?{' '}
                <Link
                    href={
                        joining
                            ? `/?callbackUrl=${encodeURIComponent(callbackUrl)}`
                            : '/'
                    }
                    className="font-medium text-primary hover:underline"
                >
                    Log in
                </Link>
            </p>
        </form>
    );
}
