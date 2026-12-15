import { SESSION_COOKIE } from "@oauth/constants";
import { Session } from "@oauth/db";
import type { NextFunction, Request, Response } from "express";
import { hashToken, SESSION_COOKIE_OPTIONS } from "../lib/session-token";

export async function loadSession(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const token: unknown = req.cookies?.[SESSION_COOKIE];

  if (typeof token !== "string" || token.length === 0) {
    return next();
  }
  const session = await Session.findOne({
    tokenHash: hashToken(token),
    expiresAt: {
      $gt: new Date()
    }
  }).lean();
  if(!session){
    res.clearCookie(SESSION_COOKIE, SESSION_COOKIE_OPTIONS);
    return next();
  }
  req.user = {
    id: session.userId.toString()
  };
  return next();
}
