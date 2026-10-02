const isLocalHost = (value: string) =>
    /localhost|127\.0\.0\.1/.test(value);

export const publicOrigin = (headerStore: {
    get(name: string): string | null;
}) => {
    const host = (
        headerStore.get('x-forwarded-host') ??
        headerStore.get('host') ??
        ''
    )
        .split(',')[0]
        .trim();
    const proto =
        headerStore.get('x-forwarded-proto')?.split(',')[0].trim() ||
        (host && isLocalHost(host) ? 'http' : 'https');
    const fromRequest = host ? `${proto}://${host}` : null;
    const fromAuth =
        process.env.AUTH_URL?.replace(/\/$/, '').replace(/\/api\/auth$/, '') ??
        null;
    if (fromRequest && !isLocalHost(fromRequest)) return fromRequest;
    if (fromAuth && !isLocalHost(fromAuth)) return fromAuth;
    return fromRequest ?? fromAuth ?? 'http://localhost:3000';
};

export const chatgptCanReach = (origin: string) =>
    origin.startsWith('https://') && !isLocalHost(origin);
