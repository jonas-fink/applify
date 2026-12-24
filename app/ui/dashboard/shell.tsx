'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import clsx from 'clsx';
import { BrandMark } from '@/app/ui/brand-mark';

export function DashboardShell({
    nav,
    children,
}: {
    nav: ReactNode;
    children: ReactNode;
}) {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const menuRef = useRef<HTMLButtonElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const media = window.matchMedia('(max-width: 767px)');
        const sync = () => {
            setIsMobile(media.matches);
            if (!media.matches) setOpen(false);
        };
        sync();
        media.addEventListener('change', sync);
        return () => media.removeEventListener('change', sync);
    }, []);

    useEffect(() => {
        setOpen(false);
    }, [pathname]);

    useEffect(() => {
        if (!open) return;
        closeRef.current?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
                menuRef.current?.focus();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    function closeMenu() {
        setOpen(false);
        menuRef.current?.focus();
    }

    return (
        <div className="flex h-dvh w-full overflow-hidden bg-background">
            {open && (
                <button
                    type="button"
                    aria-label="Close menu"
                    className="fixed inset-0 z-40 bg-black/50 md:hidden"
                    onClick={closeMenu}
                />
            )}
            <aside
                id="dashboard-sidebar"
                inert={isMobile && !open ? true : undefined}
                className={clsx(
                    'z-50 flex h-full w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground',
                    'fixed inset-y-0 left-0 transition-transform duration-200 ease-out md:static md:translate-x-0 md:transition-none',
                    open ? 'translate-x-0' : '-translate-x-full',
                )}
            >
                <button
                    ref={closeRef}
                    type="button"
                    onClick={closeMenu}
                    aria-label="Close menu"
                    className="absolute top-3.5 right-3 z-10 flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-foreground md:hidden"
                >
                    <X className="size-4" />
                </button>
                <div
                    className="flex h-full min-h-0 flex-col"
                    onClick={(event) => {
                        if ((event.target as HTMLElement).closest('a')) {
                            setOpen(false);
                        }
                    }}
                >
                    {nav}
                </div>
            </aside>
            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex h-12 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-3 md:hidden">
                    <button
                        ref={menuRef}
                        type="button"
                        aria-label="Open menu"
                        aria-expanded={open}
                        aria-controls="dashboard-sidebar"
                        onClick={() => setOpen(true)}
                        className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                        <Menu className="size-4.5" />
                    </button>
                    <BrandMark className="size-5.5" />
                    <span className="text-[0.9375rem] font-semibold tracking-tight">
                        Docket
                    </span>
                </div>
                <main
                    className={clsx(
                        'min-h-0 min-w-0 flex-1',
                        open ? 'overflow-hidden md:overflow-auto' : 'overflow-auto',
                    )}
                >
                    {children}
                </main>
            </div>
        </div>
    );
}
