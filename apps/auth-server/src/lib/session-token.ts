import { createHash, randomBytes } from "node:crypto";
import type { CookieOptions } from "express";
import { SESSION_TTL_MS } from "@oauth/constants";

// Shared by login (set) and logout / session middleware (clear), so the
// path and flags always match. Lives here, not in @oauth/constants, because
// `secure` depends on the environment.
export const SESSION_COOKIE_OPTIONS: CookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_MS,
    path: "/",
};

export function generateSessionToken(): string {
    // 32 bytes = 256 bits of CSPRNG randomness (unguessable, unlike UUIDv7)
    return randomBytes(32).toString("base64url");
}

export function hashToken(token:string):string {
    return createHash("sha256").update(token).digest("hex");
}
