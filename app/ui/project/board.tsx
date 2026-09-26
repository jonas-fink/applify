'use client';

import { useState } from 'react';
import type {
    BoardStatus,
    Member,
    MemberRole,
    ProjectFile,
    Task,
} from '@/app/lib/definitions';
import { AddTask } from './addTask';
import { StatusColumn } from './statusColumn';
import { TaskPanel } from './taskPanel';

const STATUSES: BoardStatus[] = ['open', 'in progress', 'done'];

export function Board({
    projectId,
    tasks,
    files,
    members,
    viewerId,
    viewerRole,
}: {
    projectId: string;
    tasks: Task[];
    files: ProjectFile[];
    members: Member[];
    viewerId: string;
    viewerRole: MemberRole;
}) {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const boardTasks = tasks.filter((task) => task.status !== 'archived');
    const selected = boardTasks.find((task) => task.id === selectedId) ?? null;

    return (
        <>
            <div className="flex items-start gap-3.5 overflow-x-auto px-6 py-5">
                {STATUSES.map((status) => (
                    <StatusColumn
                        key={status}
                        status={status}
                        projectId={projectId}
                        tasks={boardTasks.filter((task) => task.status === status)}
                        files={files}
                        onOpen={setSelectedId}
                        composer={
                            status === 'open' ? (
                                <AddTask projectId={projectId} />
                            ) : undefined
                        }
                    />
                ))}
            </div>
            {selected && (
                <TaskPanel
                    key={selected.id}
                    projectId={projectId}
                    task={selected}
                    files={files}
                    members={members}
                    viewerId={viewerId}
                    viewerRole={viewerRole}
                    onClose={() => setSelectedId(null)}
                />
            )}
        </>
    );
}
