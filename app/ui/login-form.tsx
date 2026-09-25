'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { authenticate } from '../lib/actions';
import { Button } from '@/app/ui/button';
import { useActionState } from 'react';
import {
    ArrowRightIcon,
    AtSign,
    KeyIcon,
    FileExclamationPointIcon,
} from 'lucide-react';

export default function Login() {
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';
    const [errorMessage, formAction, isPending] = useActionState(
        authenticate,
        undefined,
    );
    return (
        <form action={formAction} className="space-y-3">
            <div className="bg-card-foreground flex-1 text-accent px-6 pb-4 pt-8 rounded-md">
                <h1 className="text-2xl font-mono">
                    Please log in to continue
                </h1>
                {callbackUrl.startsWith('/invite/') && (
                    <p className="mt-2 text-sm">
                        Sign in to join the project you were invited to.
                    </p>
                )}
                <div className="w-full">
                    <div>
                        <label
                            className="mb-3 mt-5 block text-xs font-medium text-accent"
                            htmlFor="email"
                        >
                            Email
                        </label>
                        <div className="relative">
                            <input
                                className="peer block w-full rounded-md border border-border py-1.5 pl-10 text-sm outline-2 placeholder:text-muted-foreground"
                                type="email"
                                id="email"
                                name="email"
                                placeholder="john@example.com"
                                required
                            />
                            <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground peer-focus:text-accent" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <label
                            className="mb-3 mt-5 block text-xs font-medium text-accent"
                            htmlFor="password"
                        >
                            Password
                        </label>
                        <div className="relative">
                            <input
                                className="peer block w-full rounded-md border border-border py-1.5 pl-10 text-sm outline-2 placeholder:text-muted-foreground"
                                id="password"
                                name="password"
                                type="password"
                                placeholder="Enter password"
                                required
                                minLength={8}
                            />
                            <KeyIcon className="pointer-events-none absolute left-3 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground peer-focus:text-accent" />
                        </div>
                    </div>
                </div>
                <input type="hidden" name="redirectTo" value={callbackUrl} />
                <div className="flex items-center justify-between">
                    <Button type="submit" className="mt-4" disabled={isPending}>
                        Log in <ArrowRightIcon className="ml-auto h-5 w-5" />
                    </Button>
                    <p className="mt-4">
                        No account yet?{' '}
                        <Link
                            href={`/sign-up?callbackUrl=${encodeURIComponent(callbackUrl)}`}
                            className="text-chart-4 hover:text-chart-3"
                        >
                            Sign up
                        </Link>
                    </p>
                </div>
                <div
                    className="flex h-8 items-end space-x-1"
                    aria-live="polite"
                    aria-atomic="true"
                >
                    {' '}
                    {errorMessage && (
                        <>
                            <FileExclamationPointIcon className="h-5 w-5 text-destructive" />
                            <p className="text-sm text-destructive">
                                {errorMessage}
                            </p>
                        </>
                    )}
                </div>
            </div>
        </form>
    );
}
