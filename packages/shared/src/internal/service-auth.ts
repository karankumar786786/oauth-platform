import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { unauthorized } from "../errors/app-error";

// Service-to-service calls (e.g. authorization → identity) carry a shared secret:
//   Authorization: Internal <INTERNAL_API_KEY>
// These routes are never proxied to browsers; the key is a second lock in case one is.

const SCHEME = "Internal ";

function sameSecret(a: string, b: string): boolean {
    const left = Buffer.from(a);
    const right = Buffer.from(b);
    // timingSafeEqual needs equal lengths; comparing lengths first leaks only the length
    return left.length === right.length && timingSafeEqual(left, right);
}

export function requireInternalKey(expectedKey: string) {
    return function internalAuth(req: Request, _res: Response, next: NextFunction) {
        const header = req.get("authorization") ?? "";
        const provided = header.startsWith(SCHEME) ? header.slice(SCHEME.length) : "";
        if (!provided || !sameSecret(provided, expectedKey)) {
            throw unauthorized("Internal API key required");
        }
        next();
    };
}

export class InternalApiError extends Error {
    constructor(
        readonly status: number,
        message: string,
    ) {
        super(message);
        this.name = "InternalApiError";
    }
}

// Small JSON client for another service's /internal API
export function internalClient(baseUrl: string, apiKey: string) {
    return async function call<T>(method: string, path: string, body?: unknown): Promise<T | null> {
        const res = await fetch(`${baseUrl}${path}`, {
            method,
            headers: {
                authorization: `${SCHEME}${apiKey}`,
                ...(body === undefined ? {} : { "content-type": "application/json" }),
            },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        if (res.status === 404) return null;
        if (!res.ok) throw new InternalApiError(res.status, `${method} ${path} → ${res.status}`);
        return (await res.json()) as T;
    };
}
