import { fetchProjects } from '@/app/lib/data';
import { auth } from '@/auth';
import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Dashboard',
};

const page = async () => {
    const session = await auth();
    const projects = await fetchProjects(session!.user!.id!);
    return (
        <>
            {projects.length > 0
                ? projects.map((p) => (
                      <div
                          key={p.id}
                          className="flex flex-col gap-2 bg-card text-card-foreground p-4 w-64 rounded-md shadow-2xs"
                      >
                          <h1 className="text-2xl font-bold font-mono">
                              {p.title}
                          </h1>
                          <p className="text-card-foreground text-sm">
                              {p.description}
                          </p>
                          <div className="flex justify-between">
                              {' '}
                              <p className="text-destructive text-sm font-semibold">
                                  {p.due}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                  {p.status}
                              </p>
                          </div>
                      </div>
                  ))
                : 'There are no Projects yet'}
        </>
    );
};

export default page;
