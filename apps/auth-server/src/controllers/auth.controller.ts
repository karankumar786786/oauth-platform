import { Request, Response } from "express";
import { SignupInput } from "../schemas/auth.schema";
import { User } from "@oauth/db";

export async function signup(req: Request, res: Response) {
  const { email, password, name } = req.body as SignupInput;
  const passwordHash = await Bun.password.hash(password);
  try {
    const user = await User.create({ email, passwordHash, name });
    return res.status(201).json({
      id: user._id,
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
