import mongoose from "mongoose";


const userSchema = new mongoose.Schema(
    {
        email:{
            type: String,
            required: true,
            unique: true,
            trim:true,
            lowercase:true,
            index: true
        },
        passwordHash:{
            type: String,
            required: true,
            select: false
        },
        name:{
            type: String,
        },
        emailVerified:{
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

export const User = mongoose.model("Users",userSchema);

export type UserDoc = mongoose.InferSchemaType<typeof userSchema>