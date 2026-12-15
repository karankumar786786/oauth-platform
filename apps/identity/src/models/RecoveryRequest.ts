import { mongoose } from "@oauth/mongo";

// "I forgot my password" for an email. Created for every request, account or not, so the
// response never reveals whether the email is registered; only real accounts get a code.
const recoveryRequestSchema = new mongoose.Schema({
    _id: { type: String }, // random token, sent to the browser as recovery_id
    emailHash: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    expiresAt: { type: Date, required: true },
});

recoveryRequestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RecoveryRequest = mongoose.model("RecoveryRequest", recoveryRequestSchema);
