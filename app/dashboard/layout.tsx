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
        <div className="flex min-h-screen w-full">
            <div className="border-r border-sidebar-border text-card-foreground w-1/5">
                <Nav projects={projects} />
            </div>
            <div className="grow p-6 md:p-12">{children}</div>
        </div>
    );
}
