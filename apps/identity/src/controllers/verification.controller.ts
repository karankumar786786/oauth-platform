import type { Request, Response } from "express";
import { badRequest, unauthorized } from "@oauth/shared";
import { User } from "../models";
import { consumeCode, issueCode, securityEvent, sendEmail, sendSms } from "../lib";
import type { CodeInput, PhoneInput } from "../schemas";

function currentUserId(req: Request): string {
    if (!req.user) throw unauthorized();
    return req.user.id;
}

// Sends a fresh email verification code (also called right after signup)
export async function issueEmailVerificationCode(user: { _id: { toString(): string }; email: string }) {
    const code = await issueCode(user._id.toString(), "email_verification", user.email);
    await sendEmail(user.email, "email_verification_code", { code });
}

export async function resendEmailVerification(req: Request, res: Response) {
    const user = await User.findById(currentUserId(req)).lean();
    if (!user) throw unauthorized();
    if (user.emailVerified) throw badRequest("Your email is already verified.");
    await issueEmailVerificationCode(user);
    return res.status(202).json({ sent_to: user.email });
}

export async function verifyEmail(req: Request, res: Response) {
    const userId = currentUserId(req);
    const { code } = req.body as CodeInput;
    const { target } = await consumeCode(userId, "email_verification", code);

    // Only mark verified if the address hasn't changed since the code was sent
    const result = await User.updateOne({ _id: userId, email: target }, { $set: { emailVerified: true } });
    if (result.matchedCount === 0) throw badRequest("Your email changed since this code was sent. Request a new one.");

    await securityEvent(req, "EMAIL_VERIFIED", { userId });
    return res.json({ emailVerified: true });
}

// Start adding/changing a phone number: text a code to it. The number is saved only once verified.
export async function startPhoneVerification(req: Request, res: Response) {
    const userId = currentUserId(req);
    const { phone } = req.body as PhoneInput;
    const code = await issueCode(userId, "phone_verification", phone);
    await sendSms(phone, "phone_verification_code", { code });
    return res.status(202).json({ sent_to: phone });
}

export async function verifyPhone(req: Request, res: Response) {
    const userId = currentUserId(req);
    const { code } = req.body as CodeInput;
    const { target } = await consumeCode(userId, "phone_verification", code);
    await User.updateOne({ _id: userId }, { $set: { phone: target, phoneVerified: true } });
    await securityEvent(req, "PHONE_VERIFIED", { userId });
    return res.json({ phone: target, phoneVerified: true });
}
