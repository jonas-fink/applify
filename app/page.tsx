import Login from '@/app/ui/login-form';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
    title: 'Login',
};
const page = () => {
    return (
        <div className="flex min-h-screen w-full items-center justify-center p-6">
            <div className="w-full max-w-md">
                <Suspense>
                    <Login />
                </Suspense>
            </div>
        </div>
    );
};

export default page;
