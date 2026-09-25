import SignUpForm from '@/app/ui/sign-up-form';

export default async function Page(props: {
    searchParams: Promise<{ callbackUrl?: string }>;
}) {
    const searchParams = await props.searchParams;
    const callbackUrl = searchParams.callbackUrl ?? '/dashboard';

    return (
        <div className="flex min-h-screen w-full items-center justify-center p-6">
            <div className="w-full max-w-md">
                <SignUpForm callbackUrl={callbackUrl} />
            </div>
        </div>
    );
}
