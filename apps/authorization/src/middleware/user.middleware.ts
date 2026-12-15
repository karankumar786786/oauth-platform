import type { Request, Response, NextFunction } from "express";
import { SESSION_COOKIE } from "@oauth/constants";
import { unauthorized } from "@oauth/shared";
import { resolveSession } from "../lib/identity-client";

// Who is the signed-in Latch user? The session cookie belongs to identity, so we ask identity.
// Sets req.user or leaves it empty; never blocks by itself.
export async function loadUser(req: Request, _res: Response, next: NextFunction) {
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof token === "string" && token.length > 0) {
        const session = await resolveSession(token);
        if (session.active) {
            req.user = { id: session.user_id };
        }
    }
    next();
}

export function requireUser(req: Request, _res: Response, next: NextFunction) {
    if (!req.user) {
        throw unauthorized();
    }
    next();
}
