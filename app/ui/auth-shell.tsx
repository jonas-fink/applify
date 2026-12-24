import Link from 'next/link';
import { BrandMark } from '@/app/ui/brand-mark';

/** Split auth layout: proof on the left, the form on the right. */
export function AuthShell({
    headline,
    lede,
    aside,
    children,
}: {
    headline: React.ReactNode;
    lede: string;
    aside: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <div className="flex min-h-screen w-full">
            <div className="hidden w-[44%] max-w-xl shrink-0 flex-col justify-between border-r border-sidebar-border bg-sidebar p-12 lg:flex">
                <Link href="/" className="flex items-center gap-2.5">
                    <BrandMark className="size-6.5" />
                    <span className="text-base font-semibold tracking-tight">
                        Docket
                    </span>
                </Link>

                <div>
                    <h2 className="font-serif text-[2.75rem] leading-[1.12] tracking-tight">
                        {headline}
                    </h2>
                    <p className="mt-5 max-w-sm text-[0.9375rem] leading-relaxed text-muted-foreground">
                        {lede}
                    </p>
                </div>

                {aside}
            </div>

            <div className="flex flex-1 items-center justify-center p-6 sm:p-14">
                <div className="w-full max-w-96">
                    <Link
                        href="/"
                        className="mb-8 inline-flex items-center gap-2.5 lg:hidden"
                    >
                        <BrandMark className="size-6.5" />
                        <span className="text-base font-semibold tracking-tight">
                            Docket
                        </span>
                    </Link>
                    {children}
                </div>
            </div>
        </div>
    );
}
