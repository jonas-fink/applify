'use client';

import Link from 'next/link';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import type { Member, Project, Status } from '@/app/lib/definitions';
import { Button } from '@/app/ui/button';
import { formatDue, isoInDays } from '@/app/ui/due';

const ALL = 'all';
const UNASSIGNED = 'unassigned';
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const VISIBLE_PER_DAY = 3;

const selectClass =
    'h-8 rounded-lg border border-border bg-card px-2.5 text-sm outline-none transition-colors focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20';

type ScheduledTask = {
    id: string;
    title: string;
    status: Status;
    projectId: string;
    projectTitle: string;
    assigneeId: string | null;
    iso: string;
    overdue: boolean;
};

const isoOf = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const monthCells = (year: number, month: number) => {
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const start = new Date(year, month, 1 - firstWeekday);
    const cells: Date[] = [];
    for (let i = 0; i < 42; i++) {
        const date = new Date(start);
        date.setDate(start.getDate() + i);
        cells.push(date);
    }
    if (cells[cells.length - 7].getMonth() !== month) cells.splice(-7);
    return cells;
};

const scheduledTasks = (projects: Project[]): ScheduledTask[] => {
    const tasks: ScheduledTask[] = [];
    for (const project of projects) {
        for (const task of project.tasks) {
            const due = formatDue(task.due);
            if (!due) continue;
            tasks.push({
                id: task.id,
                title: task.title,
                status: task.status,
                projectId: project.id,
                projectTitle: project.title,
                assigneeId: task.assignee_id,
                iso: due.iso,
                overdue: due.overdue,
            });
        }
    }
    return tasks.sort((a, b) => a.title.localeCompare(b.title));
};

const membersOf = (projects: Project[]) => {
    const members = new Map<string, Member>();
    for (const project of projects) {
        for (const member of project.members) {
            if (!members.has(member.id)) members.set(member.id, member);
        }
    }
    return [...members.values()].sort((a, b) => a.name.localeCompare(b.name));
};

const quiet = (status: Status) => status === 'done' || status === 'archived';

export function Calendar({ projects }: { projects: Project[] }) {
    const today = new Date();
    const [cursor, setCursor] = useState({
        year: today.getFullYear(),
        month: today.getMonth(),
    });
    const [projectId, setProjectId] = useState(ALL);
    const [assigneeId, setAssigneeId] = useState(ALL);
    const [expandedDay, setExpandedDay] = useState<string | null>(null);

    const { year, month } = cursor;
    const scoped =
        projectId === ALL
            ? projects
            : projects.filter((project) => project.id === projectId);
    const members = membersOf(scoped);
    const showProject = projectId === ALL;
    const tasks = scheduledTasks(scoped).filter((task) => {
        if (assigneeId === UNASSIGNED) return task.assigneeId === null;
        if (assigneeId === ALL) return true;
        return task.assigneeId === assigneeId;
    });
    const byDay = new Map<string, ScheduledTask[]>();
    for (const task of tasks) {
        const day = byDay.get(task.iso) ?? [];
        day.push(task);
        byDay.set(task.iso, day);
    }

    const cells = monthCells(year, month);
    const todayIso = isoInDays(0);
    const inMonth = tasks.some((task) => {
        const [taskYear, taskMonth] = task.iso.split('-').map(Number);
        return taskYear === year && taskMonth === month + 1;
    });
    const heading = new Date(year, month, 1).toLocaleDateString('en-GB', {
        month: 'long',
        year: 'numeric',
    });

    const chooseProject = (next: string) => {
        setProjectId(next);
        setExpandedDay(null);
        if (assigneeId === ALL || assigneeId === UNASSIGNED) return;
        const pool =
            next === ALL
                ? projects
                : projects.filter((project) => project.id === next);
        const stillThere = pool.some((project) =>
            project.members.some((member) => member.id === assigneeId),
        );
        if (!stillThere) setAssigneeId(ALL);
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:gap-2">
                <div className="flex items-center gap-2">
                    <label
                        htmlFor="calendar-project"
                        className="w-16 shrink-0 text-[0.78125rem] font-semibold text-muted-foreground md:w-auto"
                    >
                        Project
                    </label>
                    <select
                        id="calendar-project"
                        value={projectId}
                        onChange={(event) => chooseProject(event.target.value)}
                        className={`${selectClass} min-w-0 flex-1 md:w-auto md:flex-none`}
                    >
                        <option value={ALL}>All projects</option>
                        {projects.map((project) => (
                            <option key={project.id} value={project.id}>
                                {project.title}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="flex items-center gap-2">
                    <label
                        htmlFor="calendar-assignee"
                        className="w-16 shrink-0 text-[0.78125rem] font-semibold text-muted-foreground md:w-auto"
                    >
                        Assignee
                    </label>
                    <select
                        id="calendar-assignee"
                        value={assigneeId}
                        onChange={(event) => {
                            setAssigneeId(event.target.value);
                            setExpandedDay(null);
                        }}
                        className={`${selectClass} min-w-0 flex-1 md:w-auto md:flex-none`}
                    >
                        <option value={ALL}>Anyone</option>
                        <option value={UNASSIGNED}>Unassigned</option>
                        {members.map((member) => (
                            <option key={member.id} value={member.id}>
                                {member.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="flex items-center gap-1 md:ml-auto">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            setCursor({
                                year: today.getFullYear(),
                                month: today.getMonth(),
                            });
                            setExpandedDay(null);
                        }}
                    >
                        Today
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Previous month"
                        onClick={() => {
                            setCursor((current) =>
                                current.month === 0
                                    ? { year: current.year - 1, month: 11 }
                                    : {
                                          year: current.year,
                                          month: current.month - 1,
                                      },
                            );
                            setExpandedDay(null);
                        }}
                    >
                        <ChevronLeft />
                    </Button>
                    <h2 className="min-w-36 text-center text-sm font-semibold">
                        {heading}
                    </h2>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Next month"
                        onClick={() => {
                            setCursor((current) =>
                                current.month === 11
                                    ? { year: current.year + 1, month: 0 }
                                    : {
                                          year: current.year,
                                          month: current.month + 1,
                                      },
                            );
                            setExpandedDay(null);
                        }}
                    >
                        <ChevronRight />
                    </Button>
                </div>
            </div>

            {!inMonth && (
                <p className="text-sm text-muted-foreground">
                    No scheduled tasks this month. Only tasks with a due date
                    appear.
                </p>
            )}

            <div className="overflow-x-auto">
                <div className="min-w-176">
                    <div className="grid grid-cols-7 gap-px">
                        {WEEKDAYS.map((day) => (
                            <div
                                key={day}
                                className="px-2 pb-2 text-[0.6875rem] font-semibold tracking-[0.07em] text-muted-foreground uppercase"
                            >
                                {day}
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-border bg-border">
                        {cells.map((date) => {
                            const iso = isoOf(date);
                            const outside = date.getMonth() !== month;
                            const dayTasks = byDay.get(iso) ?? [];
                            const open = expandedDay === iso;
                            const shown = open
                                ? dayTasks
                                : dayTasks.slice(0, VISIBLE_PER_DAY);
                            const hidden = dayTasks.length - shown.length;
                            return (
                                <div
                                    key={iso}
                                    className={clsx(
                                        'flex min-h-28 flex-col gap-1 bg-card p-1.5',
                                        outside && 'bg-card/50',
                                        iso === todayIso && 'bg-primary/8',
                                    )}
                                >
                                    <span
                                        className={clsx(
                                            'px-0.5 font-mono text-[0.6875rem]',
                                            iso === todayIso
                                                ? 'font-semibold text-primary'
                                                : outside
                                                  ? 'text-muted-foreground/60'
                                                  : 'text-muted-foreground',
                                        )}
                                    >
                                        {date.getDate()}
                                    </span>
                                    {shown.map((task) => {
                                        const muted = quiet(task.status);
                                        const overdue =
                                            task.overdue && !muted;
                                        return (
                                            <Link
                                                key={task.id}
                                                href={`/dashboard/projects/${task.projectId}`}
                                                title={
                                                    showProject
                                                        ? `${task.title} · ${task.projectTitle}`
                                                        : task.title
                                                }
                                                className={clsx(
                                                    'block rounded-md px-1.5 py-1 text-[0.6875rem] leading-tight',
                                                    overdue
                                                        ? 'bg-destructive/12 text-destructive'
                                                        : muted
                                                          ? 'bg-muted/70 text-muted-foreground'
                                                          : 'bg-muted text-foreground hover:bg-primary/15',
                                                    task.status === 'done' &&
                                                        'line-through',
                                                )}
                                            >
                                                <span className="block truncate font-medium">
                                                    {task.title}
                                                </span>
                                                {showProject && (
                                                    <span className="block truncate text-[0.625rem] opacity-80">
                                                        {task.projectTitle}
                                                    </span>
                                                )}
                                            </Link>
                                        );
                                    })}
                                    {hidden > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setExpandedDay(iso)}
                                            className="px-1.5 text-left font-mono text-[0.625rem] text-muted-foreground hover:text-foreground"
                                        >
                                            +{hidden}
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
