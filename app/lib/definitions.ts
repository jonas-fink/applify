export type User = {
    id: string;
    name: string;
    email: string;
};

export type MemberRole = 'owner' | 'member';

export type Member = {
    id: string;
    name: string;
    email: string;
    role: MemberRole;
};

export type Status = 'open' | 'in progress' | 'done' | 'archived';

export type BoardStatus = Exclude<Status, 'archived'>;

export const PRIORITIES = ['A', 'B', 'C', 'D'] as const;

export type Priority = (typeof PRIORITIES)[number];

export type SubTask = {
    id: string;
    task_id: string;
    title: string;
    description: string | null;
    status: BoardStatus;
};

export type Task = {
    id: string;
    project_id: string;
    title: string;
    description: string | null;
    status: Status;
    due: string | null;
    priority: Priority | null;
    assignee_id: string | null;
    assignee_name: string | null;
    created_at: string;
    updated_at: string;
    subtasks: SubTask[];
};

export type ProjectFile = {
    id: string;
    project_id: string;
    task_id: string | null;
    folder_id: string | null;
    uploaded_by: string;
    uploaded_by_name: string;
    filename: string;
    content_type: string;
    size_bytes: number;
    created_at: string;
    task_title: string | null;
};

export type ProjectFolder = {
    id: string;
    parent_id: string | null;
    name: string;
    created_by: string;
};

export type Notification = {
    id: string;
    kind: 'invite' | 'assigned';
    project_id: string;
    project_title: string;
    task_id: string | null;
    task_title: string | null;
    actor_name: string | null;
    created_at: string;
    read_at: string | null;
};

export type Project = {
    id: string;
    user_id: string;
    title: string;
    description: string | null;
    status: BoardStatus;
    due: string | null;
    created_at: string;
    updated_at: string;
    role: MemberRole;
    members: Member[];
    tasks: Task[];
    files: ProjectFile[];
    folders: ProjectFolder[];
};
