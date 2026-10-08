import Nav from '../ui/dashboard/nav';
import { DashboardShell } from '../ui/dashboard/shell';
import { auth } from '@/auth';
import { fetchProjects } from '@/app/lib/data';

export default async function Layout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();
    const userId = session!.user!.id!;
    const projects = await fetchProjects(userId);

    return (
        <DashboardShell nav={<Nav projects={projects} userId={userId} />}>
            {children}
        </DashboardShell>
    );
}
