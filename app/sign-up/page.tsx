import SignUpForm from '@/app/ui/sign-up-form';
import { AuthShell } from '@/app/ui/auth-shell';
import { Metadata } from 'next';

export const metadata: Metadata = {
    title: { absolute: 'Sign up · Amplify' },
};

export default async function Page(props: {
    searchParams: Promise<{ callbackUrl?: string }>;
}) {
    const searchParams = await props.searchParams;
    const callbackUrl = searchParams.callbackUrl ?? '/dashboard';
    const joining = callbackUrl.startsWith('/invite/');

    return (
        <AuthShell
            headline={
                joining ? (
                    <>
                        You were invited
                        <br />
                        to a board.
                    </>
                ) : (
                    <>
                        One board.
                        <br />
                        The whole team.
                    </>
                )
            }
            lede={
                joining
                    ? 'Create an account and you land straight on the board. No email confirmation, no waiting.'
                    : 'Shared project boards with invite links, checklists and an archive that actually keeps things.'
            }
            aside={
                <p className="border-t border-sidebar-border pt-3.5 text-xs leading-relaxed text-muted-foreground">
                    Invite links expire after 7 days. The owner can revoke one
                    at any time.
                </p>
            }
        >
            <SignUpForm callbackUrl={callbackUrl} />
        </AuthShell>
    );
}
