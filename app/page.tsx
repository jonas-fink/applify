import Login from '@/app/ui/login-form';
import { AuthShell } from '@/app/ui/auth-shell';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = {
    title: { absolute: 'Login · Amplify' },
};

const page = () => {
    return (
        <AuthShell
            headline={
                <>
                    One board.
                    <br />
                    The whole team.
                </>
            }
            lede="Shared project boards with invite links, checklists and an archive that actually keeps things."
            aside={
                <div className="flex flex-col gap-2 rounded-xl border border-sidebar-border bg-card/60 p-3.5">
                    <div className="flex items-center gap-2 px-0.5 pb-0.5">
                        <span className="size-1.5 rounded-full bg-status-progress" />
                        <span className="text-xs font-semibold text-muted-foreground">
                            In progress
                        </span>
                        <span className="ml-auto font-mono text-[0.6875rem] text-muted-foreground">
                            2
                        </span>
                    </div>
                    {[
                        ['Wire up the invite flow', '3/5'],
                        ['Archive view for old tasks', '1/2'],
                    ].map(([title, count]) => (
                        <div
                            key={title}
                            className="flex items-center gap-2.5 rounded-lg border border-border bg-muted px-3 py-2.5"
                        >
                            <span className="size-3.5 shrink-0 rounded-sm border-[1.5px] border-muted-foreground" />
                            <span className="text-[0.8125rem] font-medium">
                                {title}
                            </span>
                            <span className="ml-auto font-mono text-[0.6875rem] text-muted-foreground">
                                {count}
                            </span>
                        </div>
                    ))}
                </div>
            }
        >
            <Suspense>
                <Login />
            </Suspense>
        </AuthShell>
    );
};

export default page;
