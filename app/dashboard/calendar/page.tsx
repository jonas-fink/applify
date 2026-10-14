import { fetchProjects } from '@/app/lib/data';
import { Calendar } from '@/app/ui/dashboard/calendar';
import { auth } from '@/auth';
import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Calendar',
};

export default async function Page() {
    const session = await auth();
    const projects = await fetchProjects(session!.user!.id!);

    return (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6 md:px-10 md:py-9">
            <div>
                <h1 className="text-[1.625rem] font-semibold tracking-tight">
                    Calendar
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                    Tasks with a due date, across the boards you belong to.
                </p>
            </div>
            <Calendar projects={projects} />
        </div>
    );
}
