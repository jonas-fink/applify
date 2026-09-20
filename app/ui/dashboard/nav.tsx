'use client';
import Link from 'next/link';
import {
    LayoutDashboard,
    ListChecks,
    ArchiveIcon,
    UserIcon,
} from 'lucide-react';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import type { Project } from '@/app/lib/definitions';

const links = [
    { name: 'Projects', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Tasks', href: '/dashboard/tasks', icon: ListChecks },
    { name: 'Archive', href: '/dashboard/archive', icon: ArchiveIcon },
    { name: 'Profile', href: '/dashboard/profile', icon: UserIcon },
];

const Nav = ({ projects }: { projects: Project[] }) => {
    const pathname = usePathname();

    return (
        <div className="max-w-max p-4">
            <div>
                <h1 className="text-2xl font-mono font-bold mb-8">Amplify</h1>
            </div>
            <div className="flex flex-col">
                {links.map((link) => {
                    const LinkIcon = link.icon;
                    return (
                        <Link
                            key={link.name}
                            href={link.href}
                            className={clsx(
                                'text-card-foreground flex h-12 grow gap-2 rounded-md p-3 text-sm font-medium hover:text-primary',
                                {
                                    'text-primary': pathname === link.href,
                                },
                            )}
                        >
                            <LinkIcon className="w-6" />
                            <p className="hidden md:block">{link.name}</p>
                        </Link>
                    );
                })}
            </div>
            <div>
                <h2 className="pt-8 mb-4 font-bold font-mono">
                    Recent Projects
                </h2>
                {projects.length > 0
                    ? projects.map((p) => (
                          <Link
                              href={`/dashboard/projects/${p.id}`}
                              key={p.id}
                              className="flex flex-row bg-card text-card-foreground gap-8 items-center"
                          >
                              <h1 className="font-medium ">{p.title}</h1>
                              <div className="flex justify-between">
                                  {' '}
                                  <p className="text-destructive text-xs font-semibold">
                                      {p.due}
                                  </p>
                              </div>
                          </Link>
                      ))
                    : 'There are no Projects yet'}
            </div>
        </div>
    );
};

export default Nav;
