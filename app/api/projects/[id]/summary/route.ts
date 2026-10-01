import { auth } from '@/auth';
import { fetchProject } from '@/app/lib/data';
import { buildTaskSummary, narrateSummary } from '@/app/lib/summary';

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const project = await fetchProject(id, userId);
    if (!project) {
        return Response.json({ error: 'Not found' }, { status: 404 });
    }

    const summary = buildTaskSummary(project.tasks);
    let narrative: string | null = null;
    let narrativeError: string | null = null;

    try {
        narrative = await narrateSummary(
            { title: project.title, description: project.description },
            project.tasks,
            summary,
        );
    } catch (error) {
        narrativeError =
            error instanceof Error
                ? error.message
                : 'Could not write a summary.';
        if (!narrativeError.startsWith('Add GEMINI_API_KEY')) {
            console.error(error);
        }
    }

    return Response.json({
        project: { id: project.id, title: project.title },
        ...summary,
        narrative,
        narrativeError,
    });
}
