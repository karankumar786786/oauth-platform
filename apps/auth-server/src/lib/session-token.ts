import { createHash, randomBytes } from "node:crypto";


export const SESSION_COOKIE = "sid";
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000; 

export function generateSessionToken(): string {
    // 32 bytes = 256 bits of CSPRNG randomness (unguessable, unlike UUIDv7)
    return randomBytes(32).toString("base64url");
}

export function hashToken(token:string):string {
    return createHash("sha256").update(token).digest("hex");
}