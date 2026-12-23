'use server';

import { signIn, signOut, getUser, createUser } from '@/auth';
import { AuthError } from 'next-auth';
import { headers } from 'next/headers';
import {
    clientKey,
    loginByEmail,
    loginByIp,
    signUpByIp,
} from './rate-limit';
import { RegisterSchema, type ActionState } from './schemas';

const visitorKey = async () =>
    clientKey((await headers()).get('x-forwarded-for'));

export const authenticate = async (
    prevState: string | undefined,
    formData: FormData,
) => {
    // Counted before the password check, so parallel requests cannot slip through.
    const ip = await visitorKey();
    const email = String(formData.get('email') ?? '')
        .trim()
        .toLowerCase()
        .slice(0, 254);
    if (!loginByIp.take(ip) || !loginByEmail.take(email)) {
        return 'Too many login attempts. Please try again in 15 minutes.';
    }

    try {
        formData.set('redirectTo', safeRedirect(formData.get('redirectTo')));
        await signIn('credentials', formData);
    } catch (error) {
        if (error instanceof AuthError) {
            switch (error.type) {
                case 'CredentialsSignin':
                    return 'Invalid credentials.';
                default:
                    return 'Something went wrong.';
            }
        }
        // A successful login leaves through the redirect error.
        loginByIp.refund(ip);
        loginByEmail.refund(email);
        throw error;
    }
};

const safeRedirect = (value: FormDataEntryValue | null) => {
    if (typeof value !== 'string') return '/dashboard';
    if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
        return '/dashboard';
    }
    const path = value.split('?')[0];
    if (path.includes('://')) return '/dashboard';
    return value;
};

export const signOutAction = async () => {
    await signOut({ redirectTo: '/' });
};

export const registerAction = async (
    prevState: ActionState | null | undefined,
    formData: FormData,
): Promise<ActionState | undefined> => {
    const parsed = RegisterSchema.safeParse({
        name: formData.get('name'),
        email: formData.get('email'),
        password: formData.get('password'),
    });
    if (!parsed.success) {
        return { error: parsed.error.issues[0].message };
    }
    const { name, email, password } = parsed.data;

    if (!signUpByIp.take(await visitorKey())) {
        return { error: 'Too many sign-ups. Please try again in an hour.' };
    }

    try {
        const existing = await getUser(email);
        if (existing) {
            return { error: 'A user with this email already exists.' };
        }
        await createUser(name, email, password);
    } catch {
        return { error: 'Database error: Failed to create account.' };
    }

    await signIn('credentials', {
        email,
        password,
        redirectTo: safeRedirect(formData.get('redirectTo')),
    });
};
