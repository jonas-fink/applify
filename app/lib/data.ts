import postgres from 'postgres';
import type { Project } from './definitions';

export const sql = postgres(process.env.POSTGRES_URL!, { ssl: 'require' });

export const fetchProjects = async (userId: string) => {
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
            FROM projects p WHERE p.user_id = ${userId}
        ) p`;
    return projects;
};
