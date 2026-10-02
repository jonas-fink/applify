'use server';

import { signIn, signOut, getUser, createUser } from '@/auth';
import { AuthError } from 'next-auth';
import { RegisterSchema, type ActionState } from './schemas';

export const authenticate = async (
    prevState: string | undefined,
    formData: FormData,
) => {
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
