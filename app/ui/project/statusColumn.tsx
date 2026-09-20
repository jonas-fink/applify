import { Status, Task } from '@/app/lib/definitions';

export function StatusColumn({
    tasks,
    status,
}: {
    tasks: Task[];
    status: Status;
}) {
    return (
        <div className="flex-1 min-w-64 flex flex-col gap-2">
            <h2 className="flex justify-between font-mono font-bold capitalize border-b border-sidebar-border pb-2">
                {status}
                <span className="text-muted-foreground">{tasks.length}</span>
            </h2>
            {tasks.map((task) => (
                <div
                    key={task.id}
                    className="rounded-md border border-sidebar-border p-3"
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
