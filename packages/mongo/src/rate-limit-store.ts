import type { RateLimitStore } from "@oauth/shared";
import mongoose from "mongoose";

type Bucket = { _id: string; count: number; resetAt: Date };

// Rate-limit counters in MongoDB instead of process memory (and instead of Redis),
// so every instance of every service shares the same buckets.
// One atomic update per hit: inside the window → count+1, window over (or new key) → restart at 1.
// A TTL index on resetAt removes old buckets on its own.
export class MongoRateLimitStore implements RateLimitStore {
    private indexReady: Promise<unknown> | undefined;

    constructor(private readonly collectionName = "rateLimits") {}

    private get collection() {
        return mongoose.connection.collection<Bucket>(this.collectionName);
    }

    async hit(key: string, windowMs: number): Promise<{ count: number; resetAt: Date }> {
        this.indexReady ??= this.collection.createIndex({ resetAt: 1 }, { expireAfterSeconds: 0 });
        await this.indexReady;

        const now = new Date();
        const inWindow = { $gt: ["$resetAt", now] };
        const bucket = await this.collection.findOneAndUpdate(
            { _id: key },
            [
                {
                    $set: {
                        count: { $cond: [inWindow, { $add: ["$count", 1] }, 1] },
                        resetAt: { $cond: [inWindow, "$resetAt", new Date(now.getTime() + windowMs)] },
                    },
                },
            ],
            { upsert: true, returnDocument: "after" },
        );
        if (!bucket) throw new Error("rate limit update returned no document");
        return { count: bucket.count, resetAt: bucket.resetAt };
    }
}
