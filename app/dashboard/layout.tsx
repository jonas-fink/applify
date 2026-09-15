import Nav from '../ui/dashboard/nav';

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex-h-screen flex-col md:flex-row md:overflow-hidden">
            <div>
                <Nav />
            </div>
            <div>{children}</div>
        </div>
    );
}
