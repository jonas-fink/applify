'use server';

import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { isUuid, sql } from './data';
import { describeFile, isPreviewable, MAX_FILE_BYTES } from './file-types';
import {
    deleteObject,
    inspectObject,
    presignDownload,
    presignUpload,
    storageConfigured,
} from './storage';

export type FileResult = {
    message?: string;
    url?: string;
    fileId?: string;
    contentType?: string;
};

const unconfigured = 'File storage is not configured.';

const viewer = async (projectId: string, userId: string) => {
    const [row] = await sql<{ role: 'owner' | 'member' }[]>`
        SELECT role FROM project_members
        WHERE project_id = ${projectId} AND user_id = ${userId}
    `;
    return row ?? null;
};

export const requestUpload = async (
    projectId: string,
    input: {
        filename: string;
        sizeBytes: number;
        taskId?: string | null;
        folderId?: string | null;
    },
): Promise<FileResult> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { message: 'You must be signed in.' };
    if (!isUuid(projectId)) return { message: 'Project not found.' };
    if (!storageConfigured()) return { message: unconfigured };

    const described = describeFile(input.filename);
    if (!described) {
        return {
            message:
                'That file type is not allowed. Use a document, image, zip, or text file.',
        };
    }
    if (
        !Number.isInteger(input.sizeBytes) ||
        input.sizeBytes < 1 ||
        input.sizeBytes > MAX_FILE_BYTES
    ) {
        return { message: 'Files must be between 1 byte and 50 MB.' };
    }

    const taskId = input.taskId ?? null;
    if (taskId && !isUuid(taskId)) {
        return { message: 'Task not found.' };
    }
    const folderId = input.folderId ?? null;
    if (folderId && !isUuid(folderId)) {
        return { message: 'Folder not found.' };
    }

    const fileId = crypto.randomUUID();
    const storageKey = `projects/${projectId}/${fileId}`;

    try {
        const inserted = await sql`
            INSERT INTO project_files (
                id, project_id, task_id, folder_id, uploaded_by, filename,
                content_type, size_bytes, storage_key, status
            )
            SELECT
                ${fileId}, p.id, ${taskId}, ${folderId}, ${userId}, ${described.filename},
                ${described.contentType}, ${input.sizeBytes}, ${storageKey}, 'pending'
            FROM projects p
            JOIN project_members m ON m.project_id = p.id
            WHERE p.id = ${projectId}
              AND m.user_id = ${userId}
              AND (
                ${taskId}::uuid IS NULL
                OR EXISTS (
                    SELECT 1 FROM tasks t
                    WHERE t.id = ${taskId} AND t.project_id = p.id
                )
              )
              AND (
                ${folderId}::uuid IS NULL
                OR EXISTS (
                    SELECT 1 FROM project_folders d
                    WHERE d.id = ${folderId} AND d.project_id = p.id
                )
              )
        `;
        if (inserted.count === 0) {
            return { message: 'Project not found or you do not have access to it.' };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Could not start the upload.' };
    }

    const url = await presignUpload(storageKey, described.contentType);
    if (!url) {
        await sql`DELETE FROM project_files WHERE id = ${fileId}`;
        return { message: unconfigured };
    }

    return { url, fileId, contentType: described.contentType };
};

export const completeUpload = async (
    projectId: string,
    fileId: string,
): Promise<FileResult> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { message: 'You must be signed in.' };
    if (!isUuid(projectId) || !isUuid(fileId)) {
        return { message: 'File not found.' };
    }

    const member = await viewer(projectId, userId);
    if (!member) return { message: 'Project not found or you do not have access to it.' };

    const [file] = await sql<
        { storage_key: string; size_bytes: string | number; content_type: string; status: string }[]
    >`
        SELECT storage_key, size_bytes, content_type, status
        FROM project_files
        WHERE id = ${fileId} AND project_id = ${projectId}
    `;
    if (!file) return { message: 'File not found.' };
    if (file.status === 'ready') {
        revalidatePath('/dashboard', 'layout');
        return {};
    }

    const object = await inspectObject(file.storage_key);
    const expectedSize = Number(file.size_bytes);
    const expectedType = file.content_type.toLowerCase();
    const matches =
        object != null &&
        object.size === expectedSize &&
        object.contentType === expectedType;
    if (!matches) {
        if (object?.size != null) {
            try {
                await deleteObject(file.storage_key);
            } catch (error) {
                console.error(error);
                return { message: 'Could not remove the rejected upload.' };
            }
        }
        await sql`DELETE FROM project_files WHERE id = ${fileId} AND status = 'pending'`;
        return {
            message:
                object?.size == null
                    ? 'Upload did not finish. Try again.'
                    : 'Uploaded file did not match the declared size or type.',
        };
    }

    await sql`
        UPDATE project_files
        SET status = 'ready'
        WHERE id = ${fileId} AND project_id = ${projectId} AND status = 'pending'
    `;
    revalidatePath('/dashboard', 'layout');
    return {};
};

export const downloadFile = async (
    projectId: string,
    fileId: string,
    preview = false,
): Promise<FileResult> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { message: 'You must be signed in.' };
    if (!isUuid(projectId) || !isUuid(fileId)) {
        return { message: 'File not found.' };
    }

    const member = await viewer(projectId, userId);
    if (!member) return { message: 'Project not found or you do not have access to it.' };

    const [file] = await sql<{ storage_key: string; filename: string; content_type: string }[]>`
        SELECT storage_key, filename, content_type
        FROM project_files
        WHERE id = ${fileId} AND project_id = ${projectId} AND status = 'ready'
    `;
    if (!file) return { message: 'File not found.' };

    const inline = preview === true && isPreviewable(file.content_type);
    const url = await presignDownload(
        file.storage_key,
        file.filename,
        file.content_type,
        inline ? 'inline' : 'attachment',
    );
    if (!url) return { message: unconfigured };
    return { url };
};

export const deleteFile = async (
    projectId: string,
    fileId: string,
): Promise<FileResult> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { message: 'You must be signed in.' };
    if (!isUuid(projectId) || !isUuid(fileId)) {
        return { message: 'File not found.' };
    }

    const [file] = await sql<{ storage_key: string }[]>`
        SELECT f.storage_key
        FROM project_files f
        JOIN project_members m ON m.project_id = f.project_id
        WHERE f.id = ${fileId}
          AND f.project_id = ${projectId}
          AND m.user_id = ${userId}
          AND (m.role = 'owner' OR f.uploaded_by = ${userId})
    `;
    if (!file) {
        return { message: 'File not found or you cannot delete it.' };
    }

    try {
        await deleteObject(file.storage_key);
    } catch (error) {
        console.error(error);
        return { message: 'Could not delete the file from storage.' };
    }

    await sql`DELETE FROM project_files WHERE id = ${fileId} AND project_id = ${projectId}`;
    revalidatePath('/dashboard', 'layout');
    return {};
};

export const attachFile = async (
    projectId: string,
    fileId: string,
    taskId: string | null,
): Promise<FileResult> => {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { message: 'You must be signed in.' };
    if (!isUuid(projectId) || !isUuid(fileId)) {
        return { message: 'File not found.' };
    }
    if (taskId && !isUuid(taskId)) return { message: 'Task not found.' };

    try {
        const result = await sql`
            UPDATE project_files f
            SET task_id = ${taskId}
            FROM project_members m
            WHERE f.id = ${fileId}
              AND f.project_id = ${projectId}
              AND f.status = 'ready'
              AND m.project_id = f.project_id
              AND m.user_id = ${userId}
              AND (
                ${taskId}::uuid IS NULL
                OR EXISTS (
                    SELECT 1 FROM tasks t
                    WHERE t.id = ${taskId} AND t.project_id = f.project_id
                )
              )
        `;
        if (result.count === 0) {
            return { message: 'File not found or you do not have access to it.' };
        }
    } catch (error) {
        console.error(error);
        return { message: 'Could not update the file.' };
    }

    revalidatePath('/dashboard', 'layout');
    return {};
};
