import type { NextFunction, Request, Response } from "express";
import { badRequest, forbidden } from "../errors/app-error";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// CSRF protection for a cookie-authenticated JSON API.
//
// 1. Origin check: browsers attach an Origin header to every cross-site POST/PATCH/DELETE,
//    including plain HTML form posts. If it is present and not one of ours → 403.
//    (No Origin = not a browser cross-site request, e.g. curl or server-to-server.)
// 2. JSON only: a request with a body must be application/json. An HTML <form> on another
//    site cannot send JSON, so this closes the classic form-based CSRF path even if a
//    browser ever omitted Origin.
// The session cookie's SameSite=Lax is the third layer.
export function requireJsonAndOrigin(allowedOrigins: ReadonlySet<string>) {
    return function csrfMiddleware(req: Request, _res: Response, next: NextFunction) {
        if (SAFE_METHODS.has(req.method)) {
            return next();
        }

        const origin = req.get("origin");
        if (origin && !allowedOrigins.has(origin)) {
            throw forbidden("Cross-origin request blocked");
        }

        const hasBody = Number(req.get("content-length") ?? 0) > 0 || req.get("transfer-encoding") !== undefined;
        if (hasBody && !req.is("application/json")) {
            throw badRequest("Content-Type must be application/json");
        }

        next();
    };
}
