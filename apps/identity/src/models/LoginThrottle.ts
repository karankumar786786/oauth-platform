import { mongoose } from "@oauth/mongo";

// Failed password attempts per email address (keyed by its hash). Tracked whether or not
// an account exists, so a locked "ghost" email behaves exactly like a locked real one and
// the lockout cannot be used to discover which emails are registered.
const loginThrottleSchema = new mongoose.Schema({
    _id: { type: String }, // sha256 of the normalised email
    failures: { type: Number, default: 0 },
    // how many times this email has been locked recently; each lock lasts twice as long
    lockLevel: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    // forget everything a day after the last activity
    expiresAt: { type: Date, required: true },
});

loginThrottleSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const LoginThrottle = mongoose.model("LoginThrottle", loginThrottleSchema);
