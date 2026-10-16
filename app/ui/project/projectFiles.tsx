'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    ChevronRight,
    Download,
    Eye,
    Folder,
    FolderPlus,
    Link2Off,
    Pencil,
    Trash2,
    X,
} from 'lucide-react';
import { Button } from '@/app/ui/button';
import type { MemberRole, ProjectFile, ProjectFolder } from '@/app/lib/definitions';
import {
    attachFile,
    completeUpload,
    deleteFile,
    downloadFile,
    requestUpload,
} from '@/app/lib/file.actions';
import {
    createFolder,
    deleteFolder,
    moveFile,
    renameFolder,
} from '@/app/lib/folder.actions';
import { FILE_ACCEPT, isPreviewable } from '@/app/lib/file-types';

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
    folders = [],
    folderId = null,
}: {
    projectId: string;
    files: ProjectFile[];
    viewerId: string;
    viewerRole: MemberRole;
    taskId?: string | null;
    // Only the project files page passes folders; the task panel stays flat.
    folders?: ProjectFolder[];
    folderId?: string | null;
}) {
    const visible = taskId
        ? files.filter((file) => file.task_id === taskId)
        : files.filter((file) => file.folder_id === folderId);
    const library = files.filter((file) => file.task_id == null);
    const [message, setMessage] = useState<string | null>(null);
    const [preview, setPreview] = useState<{
        url: string;
        file: ProjectFile;
    } | null>(null);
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
                    folderId: taskId ? null : folderId,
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
            {!taskId && (
                <Folders
                    projectId={projectId}
                    folders={folders}
                    folderId={folderId}
                    viewerId={viewerId}
                    viewerRole={viewerRole}
                    disabled={pending}
                    run={run}
                />
            )}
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
                        : folderId
                          ? 'No files in this folder.'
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
                                <div className="flex flex-wrap items-center gap-2">
                                    {!taskId && folders.length > 0 && (
                                        <select
                                            aria-label={`Move ${file.filename} to folder`}
                                            value={file.folder_id ?? ''}
                                            disabled={pending}
                                            onChange={(event) =>
                                                run(() =>
                                                    moveFile(
                                                        projectId,
                                                        file.id,
                                                        event.target.value || null,
                                                    ),
                                                )
                                            }
                                            className="max-w-40 rounded-lg border border-border bg-card px-2 py-1 text-xs"
                                        >
                                            <option value="">Project root</option>
                                            {folders.map((folder) => (
                                                <option key={folder.id} value={folder.id}>
                                                    {folderPath(folders, folder.id)
                                                        .map((f) => f.name)
                                                        .join(' / ')}
                                                </option>
                                            ))}
                                        </select>
                                    )}
                                    {isPreviewable(file.content_type) && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            disabled={pending}
                                            onClick={() => {
                                                setMessage(null);
                                                startTransition(async () => {
                                                    const result = await downloadFile(
                                                        projectId,
                                                        file.id,
                                                        true,
                                                    );
                                                    if (result.url) {
                                                        setPreview({ url: result.url, file });
                                                    } else {
                                                        setMessage(
                                                            result.message ??
                                                                'Could not open the preview.',
                                                        );
                                                    }
                                                });
                                            }}
                                        >
                                            <Eye data-icon="inline-start" />
                                            Preview
                                        </Button>
                                    )}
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
                                        <Download data-icon="inline-start" />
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
                                            <Link2Off data-icon="inline-start" />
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
                                            <Trash2 data-icon="inline-start" />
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
            {preview && (
                <dialog
                    ref={(dialog) => {
                        if (dialog && !dialog.open) dialog.showModal();
                    }}
                    onClose={() => setPreview(null)}
                    onClick={(event) => {
                        // Click on the backdrop closes it.
                        if (event.target === event.currentTarget) {
                            event.currentTarget.close();
                        }
                    }}
                    aria-label={preview.file.filename}
                    className="m-auto max-h-[90vh] w-[min(64rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-popover p-0 text-popover-foreground shadow-lg backdrop:bg-black/60"
                >
                    <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
                        <p className="truncate text-sm font-medium">
                            {preview.file.filename}
                        </p>
                        <form method="dialog">
                            <Button type="submit" size="icon-sm" variant="ghost" aria-label="Close preview">
                                <X />
                            </Button>
                        </form>
                    </div>
                    {preview.file.content_type === 'application/pdf' ? (
                        <iframe
                            src={preview.url}
                            title={preview.file.filename}
                            className="h-[80vh] w-full"
                        />
                    ) : (
                        // eslint-disable-next-line @next/next/no-img-element -- presigned R2 URL, next/image would proxy it
                        <img
                            src={preview.url}
                            alt={preview.file.filename}
                            className="mx-auto max-h-[80vh] w-auto object-contain"
                        />
                    )}
                </dialog>
            )}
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

// Root-first chain of folders ending at `id`. Depth-capped so a bad row can't loop.
const folderPath = (folders: ProjectFolder[], id: string | null) => {
    const byId = new Map(folders.map((folder) => [folder.id, folder]));
    const path: ProjectFolder[] = [];
    let current = id ? byId.get(id) : undefined;
    while (current && path.length < 50) {
        path.unshift(current);
        current = current.parent_id ? byId.get(current.parent_id) : undefined;
    }
    return path;
};

function Folders({
    projectId,
    folders,
    folderId,
    viewerId,
    viewerRole,
    disabled,
    run,
}: {
    projectId: string;
    folders: ProjectFolder[];
    folderId: string | null;
    viewerId: string;
    viewerRole: MemberRole;
    disabled: boolean;
    run: (action: () => Promise<{ message?: string }>) => void;
}) {
    const [name, setName] = useState('');
    const base = `/dashboard/projects/${projectId}/files`;
    const href = (id: string | null) => (id ? `${base}?folder=${id}` : base);
    const path = folderPath(folders, folderId);
    const children = folders.filter((folder) => folder.parent_id === folderId);

    return (
        <div className="space-y-3">
            <nav aria-label="Folder" className="flex flex-wrap items-center gap-1 text-sm">
                <Link href={href(null)} className="text-muted-foreground hover:text-foreground">
                    All files
                </Link>
                {path.map((folder) => (
                    <span key={folder.id} className="flex items-center gap-1">
                        <ChevronRight className="size-3.5 text-muted-foreground" />
                        <Link
                            href={href(folder.id)}
                            aria-current={folder.id === folderId ? 'page' : undefined}
                            className="hover:text-foreground aria-[current=page]:font-medium"
                        >
                            {folder.name}
                        </Link>
                    </span>
                ))}
            </nav>

            {children.length > 0 && (
                <ul className="divide-y divide-border rounded-xl border border-border">
                    {children.map((folder) => {
                        const canEdit =
                            viewerRole === 'owner' || folder.created_by === viewerId;
                        return (
                            <li
                                key={folder.id}
                                className="flex items-center justify-between gap-3 px-4 py-2.5"
                            >
                                <Link
                                    href={href(folder.id)}
                                    className="flex min-w-0 items-center gap-2 text-sm font-medium hover:text-primary"
                                >
                                    <Folder className="size-4 shrink-0 text-muted-foreground" />
                                    <span className="truncate">{folder.name}</span>
                                </Link>
                                {canEdit && (
                                    <div className="flex items-center gap-1">
                                        <Button
                                            type="button"
                                            size="icon-sm"
                                            variant="ghost"
                                            aria-label={`Rename ${folder.name}`}
                                            disabled={disabled}
                                            onClick={() => {
                                                const next = prompt('Rename folder', folder.name);
                                                if (next == null || next.trim() === folder.name) return;
                                                run(() => renameFolder(projectId, folder.id, next));
                                            }}
                                        >
                                            <Pencil />
                                        </Button>
                                        <Button
                                            type="button"
                                            size="icon-sm"
                                            variant="ghost"
                                            aria-label={`Delete ${folder.name}`}
                                            disabled={disabled}
                                            onClick={() => {
                                                if (!confirm(`Delete folder “${folder.name}”?`)) return;
                                                run(() => deleteFolder(projectId, folder.id));
                                            }}
                                        >
                                            <Trash2 />
                                        </Button>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}

            <form
                className="flex items-center gap-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    if (!name.trim()) return;
                    run(async () => {
                        const result = await createFolder(projectId, folderId, name);
                        if (!result.message) setName('');
                        return result;
                    });
                }}
            >
                <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={100}
                    placeholder="New folder"
                    aria-label="New folder name"
                    className="min-w-0 flex-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm"
                />
                <Button type="submit" size="sm" variant="secondary" disabled={disabled || !name.trim()}>
                    <FolderPlus data-icon="inline-start" />
                    Create
                </Button>
            </form>
        </div>
    );
}
