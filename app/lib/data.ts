import postgres from 'postgres';
import type { Project } from './definitions';

export const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

const selectProjects = async (where: ReturnType<typeof sql>) => {
    const [{ projects }] = await sql<{ projects: Project[] }[]>`
        SELECT COALESCE(json_agg(p ORDER BY p.created_at), '[]') AS projects FROM (
            SELECT p.*, COALESCE((
                SELECT json_agg(t ORDER BY t.created_at) FROM (
                    SELECT t.*, COALESCE((
                        SELECT json_agg(s) FROM subtasks s WHERE s.task_id = t.id
                    ), '[]') AS subtasks
                    FROM tasks t WHERE t.project_id = p.id
                ) t
            ), '[]') AS tasks
            FROM projects p WHERE ${where}
        ) p`;
    return projects;
};

export const fetchProjects = (userId: string) =>
    selectProjects(sql`p.user_id = ${userId}`);

export const fetchProject = async (id: string, userId: string) => {
    const [project] = await selectProjects(
        sql`p.id = ${id} AND p.user_id = ${userId}`,
    );
    return project ?? null;
};
