'use client';

import { useState } from 'react';
import {
    PRIORITIES,
    type BoardStatus,
    type Member,
    type MemberRole,
    type ProjectFile,
    type Task,
} from '@/app/lib/definitions';
import { AddTask } from './addTask';
import { StatusColumn } from './statusColumn';
import { TaskPanel } from './taskPanel';

const STATUSES: BoardStatus[] = ['open', 'in progress', 'done'];
const ALL = 'all';
const UNASSIGNED = 'unassigned';
const NONE = 'none';

// A first, no priority last, then earliest due date, no due date last.
// sort() is stable, so remaining ties keep creation order.
const rank = (task: Task) =>
    task.priority ? PRIORITIES.indexOf(task.priority) : PRIORITIES.length;
const dueKey = (task: Task) => (task.due ? String(task.due).slice(0, 10) : '9999');
const byPriorityThenDue = (a: Task, b: Task) =>
    rank(a) - rank(b) || dueKey(a).localeCompare(dueKey(b));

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
    const [assigneeFilter, setAssigneeFilter] = useState(ALL);
    const [priorityFilter, setPriorityFilter] = useState(ALL);
    const boardTasks = tasks.filter((task) => task.status !== 'archived');
    const visibleTasks = boardTasks
        .filter((task) => {
            if (assigneeFilter === ALL) return true;
            if (assigneeFilter === UNASSIGNED) return task.assignee_id === null;
            return task.assignee_id === assigneeFilter;
        })
        .filter((task) => {
            if (priorityFilter === ALL) return true;
            if (priorityFilter === NONE) return task.priority === null;
            return task.priority === priorityFilter;
        })
        .sort(byPriorityThenDue);
    if (
        selectedId &&
        !visibleTasks.some((task) => task.id === selectedId)
    ) {
        setSelectedId(null);
    }
    const selected =
        visibleTasks.find((task) => task.id === selectedId) ?? null;

    return (
        <>
            <div className="flex flex-wrap items-center gap-2 px-4 pt-4 sm:px-6">
                <label
                    htmlFor="assignee-filter"
                    className="text-[0.78125rem] font-semibold text-muted-foreground"
                >
                    Assignee
                </label>
                <select
                    id="assignee-filter"
                    value={assigneeFilter}
                    onChange={(event) => setAssigneeFilter(event.target.value)}
                    className="h-8 rounded-lg border border-border bg-card px-2.5 text-sm outline-none transition-colors focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20"
                >
                    <option value={ALL}>All</option>
                    <option value={UNASSIGNED}>Unassigned</option>
                    {members.map((member) => (
                        <option key={member.id} value={member.id}>
                            {member.name}
                        </option>
                    ))}
                </select>
                <label
                    htmlFor="priority-filter"
                    className="ml-2 text-[0.78125rem] font-semibold text-muted-foreground"
                >
                    Priority
                </label>
                <select
                    id="priority-filter"
                    value={priorityFilter}
                    onChange={(event) => setPriorityFilter(event.target.value)}
                    className="h-8 rounded-lg border border-border bg-card px-2.5 text-sm outline-none transition-colors focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20"
                >
                    <option value={ALL}>All</option>
                    {PRIORITIES.map((priority) => (
                        <option key={priority} value={priority}>
                            {priority}
                        </option>
                    ))}
                    <option value={NONE}>None</option>
                </select>
            </div>
            <div className="flex w-full min-w-0 snap-x snap-mandatory scroll-px-4 items-start gap-4 overflow-x-auto px-4 py-4 sm:scroll-px-6 sm:px-6 sm:py-5 md:snap-none md:scroll-px-0 md:gap-3.5">
                {STATUSES.map((status) => (
                    <StatusColumn
                        key={status}
                        status={status}
                        projectId={projectId}
                        tasks={visibleTasks.filter(
                            (task) => task.status === status,
                        )}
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
