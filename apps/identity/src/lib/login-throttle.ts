import { LoginThrottle } from "../models";
import { config } from "../config";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_LOCK_MS = DAY_MS;

// Is sign-in for this email paused right now? Returns seconds left, or 0.
export async function lockSecondsLeft(emailHash: string): Promise<number> {
    const throttle = await LoginThrottle.findById(emailHash).lean();
    const until = throttle?.lockedUntil?.getTime() ?? 0;
    return Math.max(0, Math.ceil((until - Date.now()) / 1000));
}

// Records one wrong password. Returns the lock length in minutes if this attempt triggered a lock.
export async function recordFailure(emailHash: string): Promise<number | null> {
    const now = Date.now();
    const throttle = await LoginThrottle.findOneAndUpdate(
        { _id: emailHash },
        { $inc: { failures: 1 }, $set: { expiresAt: new Date(now + DAY_MS) } },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    ).lean();

    if (!throttle || throttle.failures < config.LOGIN_LOCK_THRESHOLD) {
        return null;
    }

    // Threshold reached: lock, doubling with each repeat (15 min, 30, 60, ... capped at 24 h)
    const lockMs = Math.min(config.LOGIN_LOCK_BASE_MINUTES * 60_000 * 2 ** throttle.lockLevel, MAX_LOCK_MS);
    await LoginThrottle.updateOne(
        { _id: emailHash },
        {
            $set: { failures: 0, lockedUntil: new Date(now + lockMs), expiresAt: new Date(now + lockMs + DAY_MS) },
            $inc: { lockLevel: 1 },
        },
    );
    return Math.round(lockMs / 60_000);
}

// Correct password: start fresh
export async function recordSuccess(emailHash: string) {
    await LoginThrottle.deleteOne({ _id: emailHash });
}
