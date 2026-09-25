import Nav from '../ui/dashboard/nav';
import { auth } from '@/auth';
import { fetchProjects } from '@/app/lib/data';

export default async function Layout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();
    const projects = await fetchProjects(session!.user!.id!);

    return (
        <div className="flex h-screen w-full overflow-hidden bg-background">
            <aside className="flex h-full w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
                <Nav projects={projects} />
            </aside>
            <main className="min-w-0 flex-1 overflow-auto">{children}</main>
        </div>
    );
}
