import Link from 'next/link';
import { BrandMark } from '@/app/ui/brand-mark';
import { buttonVariants } from '@/app/ui/button';
import { fetchInvitePreview } from '@/app/lib/data';
import { joinProject } from '@/app/lib/join-project';
import { auth } from '@/auth';

export const metadata = {
    title: { absolute: 'Join a project · Docket' },
};

function InviteCard({
    title,
    body,
    children,
}: {
    title: string;
    body: string;
    children?: React.ReactNode;
}) {
    return (
        <div className="flex min-h-screen w-full items-center justify-center p-6">
            <div className="w-full max-w-md rounded-xl border border-border bg-card p-7">
                <Link href="/" className="inline-flex items-center gap-2.5">
                    <BrandMark className="size-7 rounded-lg" />
                    <span className="text-base font-semibold tracking-tight">
                        Docket
                    </span>
                </Link>
                <h1 className="mt-5 text-[1.375rem] font-semibold tracking-tight">
                    {title}
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {body}
                </p>
                {children}
            </div>
        </div>
    );
}

export default async function Page(props: {
    params: Promise<{ token: string }>;
}) {
    const { token } = await props.params;
    const session = await auth();

    if (session?.user?.id) {
        const result = await joinProject(token);
        return (
            <InviteCard title="Could not join" body={result.error}>
                <Link href="/dashboard" className={`${buttonVariants()} mt-6`}>
                    Back to projects
                </Link>
            </InviteCard>
        );
    }

    const preview = await fetchInvitePreview(token);
    if (!preview) {
        return (
            <InviteCard
                title="Invite unavailable"
                body="This invite link is invalid or has expired. Ask the project owner for a new one."
            >
                <Link href="/" className={`${buttonVariants()} mt-6`}>
                    Log in
                </Link>
            </InviteCard>
        );
    }

    const callback = `/invite/${token}`;
    const callbackQuery = encodeURIComponent(callback);

    return (
        <InviteCard
            title={preview.title}
            body="You have been invited to this project. Sign in or create an account to join, then you can create tasks, read them, and mark them done."
        >
            <div className="mt-6 flex flex-wrap items-center gap-4">
                <Link
                    href={`/?callbackUrl=${callbackQuery}`}
                    className={buttonVariants()}
                >
                    Log in
                </Link>
                <Link
                    href={`/sign-up?callbackUrl=${callbackQuery}`}
                    className="text-sm font-medium text-primary hover:underline"
                >
                    Sign up
                </Link>
            </div>
        </InviteCard>
    );
}
