'use client';

import Link from 'next/link';
import { Button } from './button';
import { useActionState } from 'react';
import {
    ArrowRightIcon,
    AtSign,
    KeyIcon,
    FileExclamationPointIcon,
    UserRound,
} from 'lucide-react';
import { registerAction } from '../lib/actions';

export default function SignUpForm({ callbackUrl }: { callbackUrl: string }) {
    const [state, formAction, isPending] = useActionState(
        registerAction,
        undefined,
    );
    const joining = callbackUrl.startsWith('/invite/');

    return (
        <form action={formAction} className="space-y-3">
            <div className="flex-1 rounded-md bg-card-foreground px-6 pt-8 pb-4 text-accent">
                <h1 className="font-mono text-2xl">
                    {joining
                        ? 'Join your team on Applify'
                        : 'Become an Applify member'}
                </h1>
                <div className="w-full">
                    <div>
                        <label
                            className="mt-5 mb-3 block text-xs font-medium text-accent"
                            htmlFor="name"
                        >
                            Username
                        </label>
                        <div className="relative">
                            <input
                                className="peer block w-full rounded-md border border-border py-1.5 pl-10 text-sm outline-2 placeholder:text-muted-foreground"
                                type="text"
                                id="name"
                                name="name"
                                placeholder="Enter your name"
                                required
                            />
                            <UserRound className="pointer-events-none absolute top-1/2 left-3 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground peer-focus:text-accent" />
                        </div>
                    </div>
                </div>
                <div className="w-full">
                    <div>
                        <label
                            className="mt-5 mb-3 block text-xs font-medium text-accent"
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
                            <AtSign className="pointer-events-none absolute top-1/2 left-3 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground peer-focus:text-accent" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <label
                            className="mt-5 mb-3 block text-xs font-medium text-accent"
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
                            <KeyIcon className="pointer-events-none absolute top-1/2 left-3 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground peer-focus:text-accent" />
                        </div>
                    </div>
                </div>
                <input type="hidden" name="redirectTo" value={callbackUrl} />
                <div className="flex items-center justify-between">
                    <Button type="submit" className="mt-4" disabled={isPending}>
                        Sign up <ArrowRightIcon className="ml-auto h-5 w-5" />
                    </Button>
                    <p className="mt-4">
                        Already a user?{' '}
                        <Link
                            href={
                                joining
                                    ? `/?callbackUrl=${encodeURIComponent(callbackUrl)}`
                                    : '/'
                            }
                            className="text-chart-4 hover:text-chart-3"
                        >
                            Log in
                        </Link>
                    </p>
                </div>
                <div
                    className="flex h-8 items-end space-x-1"
                    aria-live="polite"
                    aria-atomic="true"
                >
                    {state?.error && (
                        <>
                            <FileExclamationPointIcon className="h-5 w-5 text-destructive" />
                            <p className="text-sm text-destructive">
                                {state.error}
                            </p>
                        </>
                    )}
                </div>
            </div>
        </form>
    );
}
