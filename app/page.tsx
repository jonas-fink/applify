import Login from '@/app/ui/login-form';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
    title: 'Login',
};
const page = () => {
    return (
        <div>
            <Suspense>
                <Login />
            </Suspense>
        </div>
    );
};

export default page;
