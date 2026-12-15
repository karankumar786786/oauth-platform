import mongoose from "mongoose";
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
        ref: "User",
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