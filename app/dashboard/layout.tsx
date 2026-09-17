import Nav from '../ui/dashboard/nav';

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <div className="sticky top-0 z-50 flex w-full bg-card-foreground">
                <Nav />
            </div>
            <div className="grow p-6 md:p-12">{children}</div>
        </div>
    );
}
