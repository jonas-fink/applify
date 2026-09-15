'use server';

import { signIn, getUser, createUser } from '@/auth';
import { AuthError } from 'next-auth';
import { z } from 'zod';
import { redirect } from 'next/navigation';

const RegisterSchema = z.object({
    name: z.string().trim().min(1, 'Name is required.'),
    email: z.email('Invalid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters long.'),
});

export type ActionState = {
    error?: string;
};

export const authenticate = async (
    prevState: string | undefined,
    formData: FormData,
) => {
    try {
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

export const registerAction = async (
    prevState: ActionState | null,
    formData: FormData,
) => {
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

    redirect('/login');
};
