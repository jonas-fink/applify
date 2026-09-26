'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/app/ui/button';
import type { MemberRole, ProjectFile } from '@/app/lib/definitions';
import {
    attachFile,
    completeUpload,
    deleteFile,
    downloadFile,
    requestUpload,
} from '@/app/lib/file.actions';
import { FILE_ACCEPT } from '@/app/lib/file-types';

const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatWhen = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
};

export function ProjectFiles({
    projectId,
    files,
    viewerId,
    viewerRole,
    taskId = null,
}: {
    projectId: string;
    files: ProjectFile[];
    viewerId: string;
    viewerRole: MemberRole;
    taskId?: string | null;
}) {
    const visible = taskId
        ? files.filter((file) => file.task_id === taskId)
        : files;
    const library = files.filter((file) => file.task_id == null);
    const [message, setMessage] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const router = useRouter();

    const upload = (list: FileList | null) => {
        const picked = list ? Array.from(list) : [];
        if (picked.length === 0) return;
        setMessage(null);
        startTransition(async () => {
            for (const file of picked) {
                const started = await requestUpload(projectId, {
                    filename: file.name,
                    sizeBytes: file.size,
                    taskId,
                });
                if (started.message || !started.url || !started.fileId) {
                    setMessage(started.message ?? 'Could not start the upload.');
                    return;
                }
                const put = await fetch(started.url, {
                    method: 'PUT',
                    body: file,
                    headers: started.contentType
                        ? { 'Content-Type': started.contentType }
                        : undefined,
                });
                if (!put.ok) {
                    setMessage('Upload failed before it reached storage.');
                    return;
                }
                const finished = await completeUpload(projectId, started.fileId);
                if (finished.message) {
                    setMessage(finished.message);
                    return;
                }
            }
            router.refresh();
        });
    };

    const run = (action: () => Promise<{ message?: string }>) => {
        setMessage(null);
        startTransition(async () => {
            const result = await action();
            if (result.message) setMessage(result.message);
            else router.refresh();
        });
    };

    return (
        <div className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-sidebar-border px-4 py-6 text-center hover:border-primary/50">
                <span className="text-sm font-medium">
                    {pending ? 'Uploading…' : 'Choose files'}
                </span>
                <span className="text-xs text-muted-foreground">
                    Documents, images, zip, and text. Up to 50 MB each.
                </span>
                <input
                    type="file"
                    multiple
                    accept={FILE_ACCEPT}
                    disabled={pending}
                    className="sr-only"
                    onChange={(event) => {
                        upload(event.target.files);
                        event.target.value = '';
                    }}
                />
            </label>

            {taskId && library.length > 0 && (
                <AttachExisting
                    files={library}
                    disabled={pending}
                    onAttach={(fileId) =>
                        run(() => attachFile(projectId, fileId, taskId))
                    }
                />
            )}

            {visible.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    {taskId
                        ? 'No files on this task.'
                        : 'No files yet. Anything you add stays with this project.'}
                </p>
            ) : (
                <ul className="divide-y divide-border rounded-xl border border-border">
                    {visible.map((file) => {
                        const canDelete =
                            viewerRole === 'owner' || file.uploaded_by === viewerId;
                        return (
                            <li
                                key={file.id}
                                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                            >
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">
                                        {file.filename}
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {formatBytes(Number(file.size_bytes))}
                                        {' · '}
                                        {file.uploaded_by_name}
                                        {' · '}
                                        {formatWhen(file.created_at)}
                                        {!taskId && file.task_title
                                            ? ` · ${file.task_title}`
                                            : ''}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="secondary"
                                        disabled={pending}
                                        onClick={() =>
                                            run(async () => {
                                                const result = await downloadFile(
                                                    projectId,
                                                    file.id,
                                                );
                                                if (result.url) {
                                                    const link = document.createElement('a');
                                                    link.href = result.url;
                                                    link.rel = 'noopener';
                                                    document.body.appendChild(link);
                                                    link.click();
                                                    link.remove();
                                                    return {};
                                                }
                                                return result;
                                            })
                                        }
                                    >
                                        Download
                                    </Button>
                                    {taskId && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            disabled={pending}
                                            onClick={() =>
                                                run(() =>
                                                    attachFile(projectId, file.id, null),
                                                )
                                            }
                                        >
                                            Unlink
                                        </Button>
                                    )}
                                    {canDelete && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="destructive"
                                            disabled={pending}
                                            onClick={() => {
                                                if (!confirm(`Delete “${file.filename}”?`)) {
                                                    return;
                                                }
                                                run(() => deleteFile(projectId, file.id));
                                            }}
                                        >
                                            Delete
                                        </Button>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
            {message && <p className="text-sm text-destructive">{message}</p>}
        </div>
    );
}

function AttachExisting({
    files,
    disabled,
    onAttach,
}: {
    files: ProjectFile[];
    disabled: boolean;
    onAttach: (fileId: string) => void;
}) {
    const [fileId, setFileId] = useState(files[0]?.id ?? '');

    return (
        <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
                event.preventDefault();
                if (fileId) onAttach(fileId);
            }}
        >
            <label className="min-w-0 flex-1 text-xs text-muted-foreground">
                Attach from the project library
                <select
                    value={fileId}
                    onChange={(event) => setFileId(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-card px-2 py-1.5 text-sm text-foreground"
                >
                    {files.map((file) => (
                        <option key={file.id} value={file.id}>
                            {file.filename}
                        </option>
                    ))}
                </select>
            </label>
            <Button type="submit" size="sm" variant="secondary" disabled={disabled}>
                Attach
            </Button>
        </form>
    );
}
