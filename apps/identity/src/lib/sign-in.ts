import type { Request, Response } from "express";
import { SESSION_COOKIE, SESSION_TTL_MS } from "@oauth/constants";
import { Session, User } from "../models";
import { describeDevice, ensureDevice } from "./device";
import { securityEvent, sendEmail } from "./events";
import { generateSessionToken, hashToken, SESSION_COOKIE_OPTIONS } from "./session-token";

const MAX_KNOWN_DEVICES = 20;

// Everything that happens once a user has proven who they are (password now, passkey later):
// session cookie, device bookkeeping, and the "new device" alert.
export async function completeSignIn(
    req: Request,
    res: Response,
    user: { _id: { toString(): string }; email: string },
    options: { isNewAccount?: boolean } = {},
) {
    const userId = user._id.toString();
    const deviceHash = ensureDevice(req, res);
    const userAgent = req.get("user-agent")?.slice(0, 400);
    const now = new Date();

    // Known device → bump lastSeenAt. Unknown → add it (keeping the 20 most recent).
    const seenBefore = await User.updateOne(
        { _id: userId, "knownDevices.hash": deviceHash },
        { $set: { "knownDevices.$.lastSeenAt": now, "knownDevices.$.userAgent": userAgent } },
    );
    const isNewDevice = seenBefore.matchedCount === 0;
    if (isNewDevice) {
        await User.updateOne(
            { _id: userId },
            {
                $push: {
                    knownDevices: {
                        $each: [{ hash: deviceHash, userAgent, firstSeenAt: now, lastSeenAt: now }],
                        $sort: { lastSeenAt: -1 },
                        $slice: MAX_KNOWN_DEVICES,
                    },
                },
            },
        );
    }

    const token = generateSessionToken();
    await Session.create({
        tokenHash: hashToken(token),
        userId,
        expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
    });
    res.cookie(SESSION_COOKIE, token, SESSION_COOKIE_OPTIONS);

    await securityEvent(req, "LOGIN_SUCCEEDED", { userId, detail: { new_device: String(isNewDevice) } });

    // A brand-new account is always on a "new" device; alerting then would just be noise
    if (isNewDevice && !options.isNewAccount) {
        await securityEvent(req, "NEW_DEVICE_LOGIN", { userId });
        await sendEmail(user.email, "new_device_login", {
            device: describeDevice(userAgent),
            ip: req.ip ?? "unknown",
        });
    }

    return { isNewDevice };
}
