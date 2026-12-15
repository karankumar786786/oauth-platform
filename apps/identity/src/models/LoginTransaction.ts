import { mongoose } from "@oauth/mongo";

// Step one of identifier-first sign-in: "this email wants to sign in".
// The browser gets the random id; step two (password, later passkey) must present it.
// Same idea as the old project's signed "init token", but kept server-side so it can be
// made single-use and needs no signing key. Removed by TTL after a few minutes.
const loginTransactionSchema = new mongoose.Schema({
    _id: { type: String }, // random token, sent to the browser as transaction_id
    email: { type: String, required: true },
    emailHash: { type: String, required: true },
    // null when no account has this email: the flow looks identical either way
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    expiresAt: { type: Date, required: true },
});

loginTransactionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const LoginTransaction = mongoose.model("LoginTransaction", loginTransactionSchema);
