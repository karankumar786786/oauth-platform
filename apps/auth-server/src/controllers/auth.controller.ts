import { Request, Response } from "express";
import { LoginInput, SignupInput } from "../schemas/auth.schema";
import { Session, User } from "@oauth/db";
import { generateSessionToken, hashToken, SESSION_COOKIE, SESSION_TTL_MS } from "../lib/session-token";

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
      return res.status(409).json({ error: "email_already_exists" });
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

export async function login(req:Request,res:Response) {
  const {email,password} = req.body as LoginInput;
  const user = await User.findOne({email}).select("+passwordHash");
  const valid = user
  ? await Bun.password.verify(password,user.passwordHash)
  : false;
  if (!user || !valid) {
    return res.status(401).json({ error: "invalid_credentials" });
  }
  const token = generateSessionToken();
  await Session.create({
    tokenHash: hashToken(token),
    userId: user._id,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });

  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_MS,
    path: "/",
  });

  return res.json({ id: user._id.toString(), email: user.email, name: user.name });
}