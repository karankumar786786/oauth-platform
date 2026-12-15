import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema({
    tokenHash: {
        type: String,
        required: true,
        unique: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref:"Users",
        required: true,
        index: true
    },
    expiresAt:{
        type: Date,
        required: true
    }
},{timestamps: true});

export const Session = mongoose.model("Sessions",sessionSchema);
