// One shared mongoose instance (from @oauth/mongo) so models use the connection it opens
import { mongoose } from "@oauth/mongo";
import { CLIENT_TYPES } from "@oauth/constants";

const clientSchema = new mongoose.Schema({
    clientId: {
        type: String,
        required: true,
        unique: true,
    },
    clientSecretHash: {
        type: String,
        select: false,          // public client ke liye khaali rahega
    },
    ownerId: {
        type: mongoose.Schema.Types.ObjectId,
        // A user id from the identity service. No `ref`: users live in another service's database.
        required: true,
        index: true,
    },
    name: {
        type: String,
        required: true,
    },
    type: {
        type: String,
        enum: Object.values(CLIENT_TYPES),
        required: true,
    },
    redirectUris: {
        type: [String],
        required: true,
    },
    allowedScopes: {
        type: [String],
        required: true,
    },
}, { timestamps: true });

export const Client = mongoose.model("Client", clientSchema);