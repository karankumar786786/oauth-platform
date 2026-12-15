import { randomUUIDv7 } from "bun";
import {  createHash } from "node:crypto";


export const SESSION_COOKIE = "sid";
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000; 

export function generateSessionToken(): string {
    return randomUUIDv7().replaceAll("-","");
}

export function hashToken(token:string):string {
    return createHash("sha256").update(token).digest("hex");
}