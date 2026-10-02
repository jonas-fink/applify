'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { authenticate } from '../lib/actions';
import { Button } from '@/app/ui/button';
import { fieldClass } from '@/app/ui/due';
import { useActionState } from 'react';
import { ArrowRight, CircleAlert } from 'lucide-react';

export default function Login() {
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';
    const [errorMessage, formAction, isPending] = useActionState(
        authenticate,
        undefined,
    );

    return (
        <form action={formAction}>
            <h1 className="text-[1.75rem] font-semibold tracking-tight">
                Log in
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
                {callbackUrl.startsWith('/invite/')
                    ? 'Sign in to join the project you were invited to.'
                    : callbackUrl.startsWith('/oauth/')
                      ? 'Sign in to connect an agent to your boards.'
                      : 'Welcome back to your boards.'}
            </p>

            <div className="mt-8 flex flex-col gap-4.5">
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
                        autoComplete="current-password"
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
                    {isPending ? 'Logging in…' : 'Log in'}
                    <ArrowRight className="size-4" />
                </Button>
            </div>

            <div aria-live="polite" aria-atomic="true">
                {errorMessage && (
                    <p className="mt-4 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-[0.8125rem] leading-snug text-destructive">
                        <CircleAlert className="mt-px size-4 shrink-0" />
                        {errorMessage}
                    </p>
                )}
            </div>

            <p className="mt-7 text-[0.8125rem] text-muted-foreground">
                No account yet?{' '}
                <Link
                    href={`/sign-up?callbackUrl=${encodeURIComponent(callbackUrl)}`}
                    className="font-medium text-primary hover:underline"
                >
                    Create one
                </Link>
            </p>
        </form>
    );
}
