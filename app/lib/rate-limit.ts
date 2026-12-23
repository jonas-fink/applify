// In memory on purpose: the app runs as a single container. A restart resets the
// counters; move them to Postgres before running more than one instance.
const MAX_KEYS = 10_000;

export const createLimiter = (limit: number, windowMs: number) => {
    const buckets = new Map<string, { count: number; resetAt: number }>();

    return {
        /** Counts one attempt. False when the key is over its limit. */
        take(key: string, now = Date.now()): boolean {
            const bucket = buckets.get(key);
            if (bucket && bucket.resetAt > now) {
                if (bucket.count >= limit) return false;
                bucket.count++;
                return true;
            }
            // Re-inserting keeps the map ordered by age, so the first key is the oldest.
            buckets.delete(key);
            if (buckets.size >= MAX_KEYS) {
                buckets.delete(buckets.keys().next().value!);
            }
            buckets.set(key, { count: 1, resetAt: now + windowMs });
            return true;
        },
        /** Gives one attempt back, so successful logins do not count. */
        refund(key: string) {
            const bucket = buckets.get(key);
            if (bucket && bucket.count > 0) bucket.count--;
        },
    };
};

/**
 * Key for the visitor behind the proxy. Only the last X-Forwarded-For entry is
 * written by our own proxy, anything before it can be forged. IPv6 is cut to
 * its /64, because one connection usually owns the whole block.
 */
export const clientKey = (forwardedFor: string | null): string => {
    const ip = forwardedFor?.split(',').at(-1)?.trim().toLowerCase();
    if (!ip) return 'unknown';
    if (!ip.includes(':') || ip.includes('.')) return ip;
    const [head, tail] = ip.split('::');
    const groups = head ? head.split(':') : [];
    if (tail !== undefined) {
        const rest = tail ? tail.split(':') : [];
        while (groups.length + rest.length < 8) groups.push('0');
        groups.push(...rest);
    }
    return groups
        .slice(0, 4)
        .map((group) => group.replace(/^0+(?=.)/, ''))
        .join(':');
};

const MINUTE = 60_000;

export const loginByIp = createLimiter(10, 15 * MINUTE);
// Higher than the IP limit: it stops guessing from many addresses, but anyone
// can use it up for someone else's email.
export const loginByEmail = createLimiter(30, 15 * MINUTE);
export const signUpByIp = createLimiter(5, 60 * MINUTE);
