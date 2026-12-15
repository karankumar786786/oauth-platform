import type { Request, Response } from "express";
import { z } from "zod";
import { badRequest } from "@oauth/shared";
import { isValidObjectId } from "@oauth/mongo";
import { Session, User } from "../models";
import { hashToken } from "../lib";

// Internal API for other services (authorization). Never proxied to browsers,
// protected by requireInternalKey. Responses use snake_case like the public APIs.

const resolveSessionBody = z.object({ session_token: z.string().min(1).max(200) });

// "Who does this session cookie belong to?" — authorization asks this during /oauth/authorize,
// because it must not read identity's database itself.
export async function resolveSession(req: Request, res: Response) {
    const parsed = resolveSessionBody.safeParse(req.body);
    if (!parsed.success) throw badRequest("session_token is required");

    const session = await Session.findOne({
        tokenHash: hashToken(parsed.data.session_token),
        expiresAt: { $gt: new Date() },
    }).lean();

    if (!session) {
        return res.json({ active: false });
    }
    return res.json({
        active: true,
        user_id: session.userId.toString(),
        // when the user actually signed in — becomes auth_time in OIDC id_tokens later
        auth_time: Math.floor(session.createdAt.getTime() / 1000),
        expires_at: Math.floor(session.expiresAt.getTime() / 1000),
    });
}

// Profile claims for a user id (consent screen, id_token, /userinfo)
export async function getUserForService(req: Request, res: Response) {
    const id = String(req.params.userId ?? "");
    if (!isValidObjectId(id)) {
        return res.status(404).json({ error: "not_found" });
    }
    const user = await User.findById(id).lean();
    if (!user) {
        return res.status(404).json({ error: "not_found" });
    }
    return res.json({
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        email_verified: user.emailVerified,
    });
}
