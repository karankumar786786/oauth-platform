import type { CookieOptions, Request, Response } from "express";
import { DEVICE_COOKIE, DEVICE_COOKIE_MAX_AGE_MS } from "@oauth/constants";
import { randomToken, sha256 } from "@oauth/shared";
import { config } from "../config";

// Device recognition. The old project bound devices to HMAC(IP + User-Agent), which breaks
// whenever a phone switches networks or the browser updates. A random long-lived cookie is
// stable across both, and only its hash is stored per user.

const DEVICE_COOKIE_OPTIONS: CookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: config.isProduction,
    maxAge: DEVICE_COOKIE_MAX_AGE_MS,
    path: "/",
};

const DEVICE_ID_PATTERN = /^[A-Za-z0-9_-]{43}$/; // 32 random bytes, base64url

function readDeviceId(req: Request): string | undefined {
    const value: unknown = req.cookies?.[DEVICE_COOKIE];
    return typeof value === "string" && DEVICE_ID_PATTERN.test(value) ? value : undefined;
}

export function currentDeviceHash(req: Request): string | undefined {
    const id = readDeviceId(req);
    return id ? sha256(id) : undefined;
}

// Returns this browser's device hash, issuing a new device cookie first if it has none
export function ensureDevice(req: Request, res: Response): string {
    let id = readDeviceId(req);
    if (!id) {
        id = randomToken(32);
        res.cookie(DEVICE_COOKIE, id, DEVICE_COOKIE_OPTIONS);
    }
    return sha256(id);
}

// "Chrome on macOS" style label for emails and the devices list, from the User-Agent
export function describeDevice(userAgent: string | undefined): string {
    if (!userAgent) return "an unknown device";
    const browser =
        /Edg\//.test(userAgent) ? "Edge"
        : /OPR\//.test(userAgent) ? "Opera"
        : /Firefox\//.test(userAgent) ? "Firefox"
        : /Chrome\//.test(userAgent) ? "Chrome"
        : /Safari\//.test(userAgent) ? "Safari"
        : "a browser";
    const os =
        /iPhone|iPad/.test(userAgent) ? "iOS"
        : /Android/.test(userAgent) ? "Android"
        : /Mac OS X/.test(userAgent) ? "macOS"
        : /Windows/.test(userAgent) ? "Windows"
        : /Linux/.test(userAgent) ? "Linux"
        : "an unknown system";
    return `${browser} on ${os}`;
}
