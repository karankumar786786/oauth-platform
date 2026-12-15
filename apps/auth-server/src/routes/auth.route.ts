import { Router } from "express";
import { signup, login, me, logout } from "../controllers";
import { validate, requireAuth } from "../middleware";
import { signupSchema, loginSchema } from "../schemas";

export const authRouter = Router();

authRouter.post("/signup", validate(signupSchema), signup);
authRouter.post("/login", validate(loginSchema), login);
authRouter.get("/me", requireAuth, me);
authRouter.post("/logout", logout);