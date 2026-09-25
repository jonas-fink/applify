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
    created_at: string;
    updated_at: string;
    subtasks: SubTask[];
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
};
