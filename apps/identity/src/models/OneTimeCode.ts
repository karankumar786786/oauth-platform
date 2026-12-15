import { mongoose } from "@oauth/mongo";

export const OTP_PURPOSES = ["email_verification", "phone_verification", "password_reset"] as const;
export type OtpPurpose = (typeof OTP_PURPOSES)[number];

// A 6-digit code sent by email or SMS. Only its hash is stored, it dies after a few minutes
// (TTL index) or after too many wrong guesses, and there is at most one live code per
// user + purpose: asking for a new one replaces the old.
const oneTimeCodeSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    purpose: { type: String, enum: OTP_PURPOSES, required: true },
    // where the code was sent; for phone verification this is the number being verified
    target: { type: String, required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
});

oneTimeCodeSchema.index({ userId: 1, purpose: 1 }, { unique: true });
oneTimeCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OneTimeCode = mongoose.model("OneTimeCode", oneTimeCodeSchema);
