import type { NextFunction, Request, Response } from "express";
import { tooManyRequests } from "../errors/app-error";

// Where hit counters live. MongoRateLimitStore (@oauth/mongo) shares them across
// processes; MemoryRateLimitStore is for unit tests and single-process tools.
export interface RateLimitStore {
    hit(key: string, windowMs: number): Promise<{ count: number; resetAt: Date }>;
}

export class MemoryRateLimitStore implements RateLimitStore {
    private readonly buckets = new Map<string, { count: number; resetAt: Date }>();

    async hit(key: string, windowMs: number) {
        const now = Date.now();
        let bucket = this.buckets.get(key);
        if (!bucket || bucket.resetAt.getTime() <= now) {
            bucket = { count: 0, resetAt: new Date(now + windowMs) };
            this.buckets.set(key, bucket);
        }
        bucket.count += 1;
        return { ...bucket };
    }
}

type RateLimitOptions = {
    store: RateLimitStore;
    // Groups counters, e.g. "login" and "signup" get separate buckets for the same IP
    name: string;
    windowMs: number;
    max: number;
    // What one bucket is counted by. Default: client IP (needs `trust proxy` behind a proxy).
    key?: (req: Request) => string;
};

// Fixed-window limiter: allows `max` requests per `windowMs` per key, then 429 + Retry-After.
export function rateLimit({ store, name, windowMs, max, key = (req) => req.ip ?? "unknown" }: RateLimitOptions) {
    return async function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
        const { count, resetAt } = await store.hit(`${name}:${key(req)}`, windowMs);

        if (count > max) {
            res.setHeader("Retry-After", Math.max(1, Math.ceil((resetAt.getTime() - Date.now()) / 1000)));
            throw tooManyRequests();
        }

        next();
    };
}
