'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import {
    agentKeyLimit,
    countAgentKeys,
    createAgentToken,
    revokeAgentKey as deleteAgentKey,
    saveAgentKey,
} from './api-keys';

export type AgentKeyState = {
    message?: string;
    token?: string;
    name?: string;
};

const KeyName = z.object({
    name: z
        .string()
        .trim()
        .min(1, 'Name the key so you can tell agents apart.')
        .max(80, 'Name must be at most 80 characters.'),
});

const missingTable = (error: unknown) =>
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '42P01';

const duplicateName = (error: unknown) =>
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23505';

export const createAgentKey = async (
    _prev: AgentKeyState,
    formData: FormData,
): Promise<AgentKeyState> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { message: 'You must be signed in to create a key.' };

    const parsed = KeyName.safeParse({ name: formData.get('name') });
    if (!parsed.success) {
        return { message: parsed.error.issues[0]?.message ?? 'Invalid name.' };
    }

    try {
        const count = await countAgentKeys(userId);
        if (count >= agentKeyLimit) {
            return {
                message: `You already have ${agentKeyLimit} keys. Revoke one before creating another.`,
            };
        }
        const token = createAgentToken();
        await saveAgentKey(userId, parsed.data.name, token);
        revalidatePath('/dashboard/agents');
        return { token, name: parsed.data.name };
    } catch (error) {
        console.error(error);
        if (missingTable(error)) {
            return {
                message:
                    'The api_keys table is missing. Apply db/schema.sql in the Supabase SQL editor.',
            };
        }
        if (duplicateName(error)) {
            return {
                message:
                    'You already have a key with that name. Revoke it or pick another name.',
            };
        }
        return { message: 'Could not create the key.' };
    }
};

export const revokeAgentKey = async (keyId: string) => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return;
    try {
        await deleteAgentKey(userId, keyId);
    } catch (error) {
        console.error(error);
    }
    revalidatePath('/dashboard/agents');
};
