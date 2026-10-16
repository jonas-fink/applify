import Nav from '../ui/dashboard/nav';
import { DashboardShell } from '../ui/dashboard/shell';
import { auth } from '@/auth';
import { fetchNotifications, fetchProjects } from '@/app/lib/data';

export default async function Layout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();
    const userId = session!.user!.id!;
    const [projects, notifications] = await Promise.all([
        fetchProjects(userId),
        fetchNotifications(userId),
    ]);

    return (
        <DashboardShell nav={<Nav projects={projects} userId={userId} notifications={notifications} />}>
            {children}
        </DashboardShell>
    );
}
