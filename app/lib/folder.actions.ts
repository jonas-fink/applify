'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { isUuid, sql } from './data';

type FolderResult = { message?: string };

const cleanName = (name: string) => name.trim().slice(0, 100);

const dbError = (error: unknown, fallback: string): FolderResult => {
    const code = (error as { code?: string })?.code;
    if (code === '23505') return { message: 'A folder with that name already exists here.' };
    if (code === '23503') return { message: "Folder isn't empty. Move or delete what's inside first." };
    console.error(error);
    return { message: fallback };
};

export const createFolder = async (
    projectId: string,
    parentId: string | null,
    name: string,
): Promise<FolderResult> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { message: 'You must be signed in.' };
    if (!isUuid(projectId)) return { message: 'Project not found.' };
    if (parentId && !isUuid(parentId)) return { message: 'Folder not found.' };
    const folderName = cleanName(name);
    if (!folderName) return { message: 'Give the folder a name.' };

    try {
        const inserted = await sql`
            INSERT INTO project_folders (project_id, parent_id, name, created_by)
            SELECT m.project_id, ${parentId}, ${folderName}, ${userId}
            FROM project_members m
            WHERE m.project_id = ${projectId}
              AND m.user_id = ${userId}
              AND (
                ${parentId}::uuid IS NULL
                OR EXISTS (
                    SELECT 1 FROM project_folders f
                    WHERE f.id = ${parentId} AND f.project_id = m.project_id
                )
              )
        `;
        if (inserted.count === 0) {
            return { message: 'Project not found or you do not have access to it.' };
        }
    } catch (error) {
        return dbError(error, 'Could not create the folder.');
    }

    revalidatePath('/dashboard', 'layout');
    return {};
};

export const renameFolder = async (
    projectId: string,
    folderId: string,
    name: string,
): Promise<FolderResult> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { message: 'You must be signed in.' };
    if (!isUuid(projectId) || !isUuid(folderId)) return { message: 'Folder not found.' };
    const folderName = cleanName(name);
    if (!folderName) return { message: 'Give the folder a name.' };

    try {
        const result = await sql`
            UPDATE project_folders f
            SET name = ${folderName}
            FROM project_members m
            WHERE f.id = ${folderId}
              AND f.project_id = ${projectId}
              AND m.project_id = f.project_id
              AND m.user_id = ${userId}
              AND (m.role = 'owner' OR f.created_by = ${userId})
        `;
        if (result.count === 0) {
            return { message: 'Folder not found or you cannot rename it.' };
        }
    } catch (error) {
        return dbError(error, 'Could not rename the folder.');
    }

    revalidatePath('/dashboard', 'layout');
    return {};
};

export const deleteFolder = async (
    projectId: string,
    folderId: string,
): Promise<FolderResult> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { message: 'You must be signed in.' };
    if (!isUuid(projectId) || !isUuid(folderId)) return { message: 'Folder not found.' };

    try {
        // Foreign keys refuse a folder that still holds files or subfolders (23503).
        const result = await sql`
            DELETE FROM project_folders f
            USING project_members m
            WHERE f.id = ${folderId}
              AND f.project_id = ${projectId}
              AND m.project_id = f.project_id
              AND m.user_id = ${userId}
              AND (m.role = 'owner' OR f.created_by = ${userId})
        `;
        if (result.count === 0) {
            return { message: 'Folder not found or you cannot delete it.' };
        }
    } catch (error) {
        return dbError(error, 'Could not delete the folder.');
    }

    revalidatePath('/dashboard', 'layout');
    return {};
};

export const moveFile = async (
    projectId: string,
    fileId: string,
    folderId: string | null,
): Promise<FolderResult> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { message: 'You must be signed in.' };
    if (!isUuid(projectId) || !isUuid(fileId)) return { message: 'File not found.' };
    if (folderId && !isUuid(folderId)) return { message: 'Folder not found.' };

    try {
        const result = await sql`
            UPDATE project_files f
            SET folder_id = ${folderId}
            FROM project_members m
            WHERE f.id = ${fileId}
              AND f.project_id = ${projectId}
              AND f.status = 'ready'
              AND m.project_id = f.project_id
              AND m.user_id = ${userId}
              AND (
                ${folderId}::uuid IS NULL
                OR EXISTS (
                    SELECT 1 FROM project_folders d
                    WHERE d.id = ${folderId} AND d.project_id = f.project_id
                )
              )
        `;
        if (result.count === 0) {
            return { message: 'File not found or you do not have access to it.' };
        }
    } catch (error) {
        return dbError(error, 'Could not move the file.');
    }

    revalidatePath('/dashboard', 'layout');
    return {};
};
