import type { Request, Response, NextFunction } from "express";
import { unauthorized } from "@oauth/shared";

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
    if (!req.user) {
        throw unauthorized();
    }
    return next();
}