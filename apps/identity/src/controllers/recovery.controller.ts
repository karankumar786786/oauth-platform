import type { Request, Response } from "express";
import { ERROR_CODES, OTP_TTL_MS } from "@oauth/constants";
import { badRequest, randomToken } from "@oauth/shared";
import { LoginThrottle, RecoveryRequest, Session, User } from "../models";
import { completeSignIn, consumeCode, emailHash, issueCode, securityEvent, sendEmail } from "../lib";
import type { RecoveryCompleteInput, RecoveryStartInput } from "../schemas";

// Step 1: "send me a code". Always 202 with a recovery_id, whether or not the email has an
// account — only a real account actually receives a code.
export async function startRecovery(req: Request, res: Response) {
    const { email } = req.body as RecoveryStartInput;
    const user = await User.findOne({ email }).select("_id email").lean();

    const recoveryId = randomToken(32);
    await RecoveryRequest.create({
        _id: recoveryId,
        emailHash: emailHash(email),
        userId: user?._id ?? null,
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
    });

    if (user) {
        const code = await issueCode(user._id.toString(), "password_reset", user.email);
        await sendEmail(user.email, "password_reset_code", { code });
        await securityEvent(req, "PASSWORD_RESET_REQUESTED", { userId: user._id.toString(), email });
    }

    return res.status(202).json({ recovery_id: recoveryId, expires_in: Math.floor(OTP_TTL_MS / 1000) });
}

// Step 2: code + new password. Success sets the password, signs out every other session
// (whoever knew the old password is kicked out) and signs this browser in.
export async function completeRecovery(req: Request, res: Response) {
    const { recovery_id, code, new_password } = req.body as RecoveryCompleteInput;

    const request = await RecoveryRequest.findOne({ _id: recovery_id, expiresAt: { $gt: new Date() } }).lean();
    if (!request) {
        throw badRequest("This reset link has expired. Start again.", { code: ERROR_CODES.INVALID_CODE });
    }
    if (!request.userId) {
        // No account behind this email: answer exactly like a wrong code
        throw badRequest("That code isn't right.", { code: ERROR_CODES.INVALID_CODE });
    }

    const userId = request.userId.toString();
    await consumeCode(userId, "password_reset", code);

    const passwordHash = await Bun.password.hash(new_password);
    const user = await User.findByIdAndUpdate(userId, { $set: { passwordHash } }, { returnDocument: "after" });
    if (!user) throw badRequest("This account no longer exists.");

    await Promise.all([
        Session.deleteMany({ userId }),
        RecoveryRequest.deleteOne({ _id: recovery_id }),
        // proving ownership of the inbox also lifts any sign-in lock
        LoginThrottle.deleteOne({ _id: request.emailHash }),
    ]);
    await securityEvent(req, "PASSWORD_RESET_COMPLETED", { userId });
    await completeSignIn(req, res, user);

    return res.json({ id: userId, email: user.email, name: user.name });
}
