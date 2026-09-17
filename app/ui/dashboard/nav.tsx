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

const links = [
    { name: 'Projects', href: '/dashboard/projects', icon: LayoutDashboard },
    { name: 'Tasks', href: '/dashboard/tasks', icon: ListChecks },
    { name: 'Archive', href: '/dashboard/archive', icon: ArchiveIcon },
    { name: 'Profile', href: '/dashboard/profile', icon: UserIcon },
];

const Nav = () => {
    const pathname = usePathname();
    return (
        <div className="flex grow items-center justify-between p-2 m-2">
            <div>
                <h1 className="text-primary text-2xl font-mono font-bold">
                    Amplify
                </h1>
            </div>
            <div className="flex">
                {links.map((link) => {
                    const LinkIcon = link.icon;
                    return (
                        <Link
                            key={link.name}
                            href={link.href}
                            className={clsx(
                                'text-accent flex h-12 grow items-center justify-center gap-2 rounded-md p-3 text-sm font-medium hover:text-primary',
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
        </div>
    );
};

export default Nav;
