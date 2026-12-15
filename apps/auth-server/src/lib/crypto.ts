import { createHash, randomBytes } from "node:crypto";

// CSPRNG random string, URL-safe. 32 bytes = 256 bits.
export function randomToken(bytes = 32): string {
    return randomBytes(bytes).toString("base64url");
}

export function sha256(value: string): string {
    return createHash("sha256").update(value).digest("hex");
}