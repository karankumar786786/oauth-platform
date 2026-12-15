// One shared mongoose instance (from @oauth/mongo) so models use the connection it opens
import { mongoose } from "@oauth/mongo";

// A browser/device this user has signed in from, recognised by the hashed `did` cookie
const knownDeviceSchema = new mongoose.Schema(
    {
        hash: { type: String, required: true },
        userAgent: { type: String, maxlength: 400 },
        firstSeenAt: { type: Date, required: true },
        lastSeenAt: { type: Date, required: true },
    },
    { _id: false },
);

const userSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            unique: true, // unique already creates the index; no separate `index: true`
            trim: true,
            lowercase: true,
        },
        passwordHash: {
            type: String,
            required: true,
            select: false,
        },
        name: {
            type: String,
        },
        emailVerified: {
            type: Boolean,
            default: false,
        },
        // E.164 (+919876543210); only set once verified by SMS code
        phone: {
            type: String,
        },
        phoneVerified: {
            type: Boolean,
            default: false,
        },
        knownDevices: {
            type: [knownDeviceSchema],
            default: [],
        },
    },
    {
        timestamps: true,
    },
);

// Name must match `ref: "User"` in other models
export const User = mongoose.model("User", userSchema);

export type UserDoc = mongoose.InferSchemaType<typeof userSchema>;
