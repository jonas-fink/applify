import { Project } from '@/app/lib/definitions';

export default function ProjectHeader({ project }: { project: Project }) {
    return (
        <div className="flex flex-col gap-4 p-4 border-b border-sidebar-border">
            <h1 className="text-3xl font-mono font-bold">{project.title}</h1>
            <details>
                <summary>Description</summary>
                {project.description}
            </details>

            <div className="flex justify-between">
                <p className="text-destructive font-bold">{project.due}</p>
                <p className="text-muted-foreground">{project.status}</p>
            </div>
        </div>
    );
}
