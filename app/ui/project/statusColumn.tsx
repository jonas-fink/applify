'use client';

import { Status, Task } from '@/app/lib/definitions';
import { moveTask } from '@/app/lib/task.actions';
import { startTransition, useState } from 'react';

export function StatusColumn({
    tasks,
    status,
    projectId,
}: {
    tasks: Task[];
    status: Status;
    projectId: string;
}) {
    const [over, setOver] = useState(false);

    return (
        <div
            onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                const taskId = e.dataTransfer.getData('text/plain');
                if (taskId)
                    startTransition(() => moveTask(projectId, taskId, status));
            }}
            className={`flex-1 min-w-64 flex flex-col gap-2 rounded-md ${
                over ? 'bg-muted' : ''
            }`}
        >
            <h2 className="flex justify-between font-mono font-bold capitalize border-b border-sidebar-border pb-2">
                {status}
                <span className="text-muted-foreground">{tasks.length}</span>
            </h2>
            {tasks.map((task) => (
                <div
                    key={task.id}
                    draggable
                    onDragStart={(e) =>
                        e.dataTransfer.setData('text/plain', task.id)
                    }
                    className="rounded-md border border-sidebar-border p-3 cursor-grab active:cursor-grabbing"
                >
                    <p className="font-medium">{task.title}</p>
                    {task.description && (
                        <p className="text-sm text-muted-foreground">
                            {task.description}
                        </p>
                    )}
                    {task.due && (
                        <p className="text-sm text-destructive">{task.due}</p>
                    )}
                </div>
            ))}
            {tasks.length === 0 && (
                <p className="text-sm text-muted-foreground">No tasks</p>
            )}
        </div>
    );
}
