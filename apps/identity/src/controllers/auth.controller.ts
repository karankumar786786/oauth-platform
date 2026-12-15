import { Request, Response } from "express";
import { LoginInput, SignupInput } from "../schemas/auth.schema";
import { Session, User } from "../models";
import { ERROR_CODES, SESSION_COOKIE, SESSION_TTL_MS } from "@oauth/constants";
import { conflict, unauthorized } from "@oauth/shared";
import { generateSessionToken, hashToken, SESSION_COOKIE_OPTIONS } from "../lib/session-token";

export async function signup(req: Request, res: Response) {
  const { email, password, name } = req.body as SignupInput;
  const passwordHash = await Bun.password.hash(password);
  try {
    const user = await User.create({ email, passwordHash, name });
    return res.status(201).json({
      id: user._id.toString(),
      email: user.email,
      name: user.name,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw conflict("An account with this email already exists", { code: ERROR_CODES.EMAIL_ALREADY_EXISTS });
    }
    throw error; 
  }
}
function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

// A real argon2id hash of a random throwaway password, made once on first login.
// When the email does not exist we still verify against it, so "no such user" takes
// as long as "wrong password" and response time cannot reveal which emails are registered.
let dummyHashPromise: Promise<string> | undefined;
function dummyPasswordHash(): Promise<string> {
  dummyHashPromise ??= Bun.password.hash(crypto.randomUUID());
  return dummyHashPromise;
}

export async function login(req:Request,res:Response) {
  const {email,password} = req.body as LoginInput;
  const user = await User.findOne({email}).select("+passwordHash");
  const hashToCheck = user ? user.passwordHash : await dummyPasswordHash();
  const passwordMatches = await Bun.password.verify(password, hashToCheck);
  const valid = user !== null && passwordMatches;
  if (!user || !valid) {
    throw unauthorized("Invalid email or password", { code: ERROR_CODES.INVALID_CREDENTIALS });
  }
  const token = generateSessionToken();
  await Session.create({
    tokenHash: hashToken(token),
    userId: user._id,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });

  res.cookie(SESSION_COOKIE, token, SESSION_COOKIE_OPTIONS);

  return res.json({ id: user._id.toString(), email: user.email, name: user.name });
}

export async function me(req: Request, res: Response) {
  if (!req.user) {
    throw unauthorized();
  }
  const user = await User.findById(req.user.id).lean();
  if (!user) {
    throw unauthorized();
  }
  return res.json({
    id: user._id.toString(),
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
  });
}

export async function logout(req: Request, res: Response) {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  if (typeof token === "string" && token.length > 0) {
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }
  res.clearCookie(SESSION_COOKIE, SESSION_COOKIE_OPTIONS);
  return res.status(204).end();
}