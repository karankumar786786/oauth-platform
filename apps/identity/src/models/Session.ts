// One shared mongoose instance (from @oauth/mongo) so models use the connection it opens
import { mongoose } from "@oauth/mongo";

const sessionSchema = new mongoose.Schema({
    tokenHash: {
        type: String,
        required: true,
        unique: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref:"User",
        required: true,
        index: true
    },
    expiresAt:{
        type: Date,
        required: true
    }
},{timestamps: true});

// TTL index: MongoDB deletes the document once expiresAt has passed
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = mongoose.model("Session",sessionSchema);
