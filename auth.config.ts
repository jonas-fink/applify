import type { NextAuthConfig } from 'next-auth';

export const authConfig = {
    pages: {
        signIn: '/',
    },
    callbacks: {
        authorized({ auth, request: { nextUrl } }) {
            const isLoggedIn = !!auth?.user;
            const isOnDashboard = nextUrl.pathname.startsWith('/dashboard');
            const isInvite = nextUrl.pathname.startsWith('/invite');
            const isOAuth =
                nextUrl.pathname.startsWith('/oauth') ||
                nextUrl.pathname.startsWith('/.well-known');
            if (isOAuth) return true;
            if (isOnDashboard) {
                if (isLoggedIn) return true;
                return false;
            }
            if (isInvite) return true;
            if (isLoggedIn) {
                return Response.redirect(new URL('/dashboard', nextUrl));
            }
            return true;
        },
        session({ session, token }) {
            session.user.id = token.sub!;
            return session;
        },
    },
    providers: [],
} satisfies NextAuthConfig;
