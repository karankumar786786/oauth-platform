import { randomToken, sha256 } from "@oauth/shared";
import type { CookieOptions } from "express";
import { SESSION_TTL_MS } from "@oauth/constants";
import { config } from "../config";

// Shared by login (set) and logout / session middleware (clear), so the
// path and flags always match. Lives here, not in @oauth/constants, because
// `secure` depends on the environment.
export const SESSION_COOKIE_OPTIONS: CookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: config.isProduction,
    maxAge: SESSION_TTL_MS,
    path: "/",
};


export function generateSessionToken(): string {
    return randomToken(32);
}

export function hashToken(token: string): string {
    return sha256(token);
}