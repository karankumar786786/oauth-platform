import { internalClient } from "@oauth/shared";
import { config } from "../config";

const callIdentity = internalClient(config.IDENTITY_URL, config.INTERNAL_API_KEY);

export type ResolvedSession =
    | { active: false }
    | { active: true; user_id: string; auth_time: number; expires_at: number };

export type IdentityUser = { id: string; email: string; name?: string; email_verified: boolean };

// Short cache so one page load (several API calls) is one round-trip to identity.
// Trade-off: after sign-out, a cached session can still work here for up to this long.
const CACHE_MS = 10_000;
const cache = new Map<string, { value: ResolvedSession; until: number }>();

export async function resolveSession(sessionToken: string): Promise<ResolvedSession> {
    const now = Date.now();
    const hit = cache.get(sessionToken);
    if (hit && hit.until > now) return hit.value;

    const value = (await callIdentity<ResolvedSession>("POST", "/internal/sessions/resolve", {
        session_token: sessionToken,
    })) ?? { active: false as const };

    cache.set(sessionToken, { value, until: now + CACHE_MS });
    if (cache.size > 10_000) {
        // crude bound on memory: drop the oldest entries
        for (const key of [...cache.keys()].slice(0, 1_000)) cache.delete(key);
    }
    return value;
}

export async function getIdentityUser(userId: string): Promise<IdentityUser | null> {
    return callIdentity<IdentityUser>("GET", `/internal/users/${encodeURIComponent(userId)}`);
}

// Tests reset state between scenarios
export function clearSessionCache() {
    cache.clear();
}
