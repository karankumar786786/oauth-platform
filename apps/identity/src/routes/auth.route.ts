import { Router } from "express";
import { signup, login, me, logout } from "../controllers";
import { validate, requireAuth, rateLimit } from "../middleware";
import { signupSchema, loginSchema } from "../schemas";
import { config } from "../config";

export const authRouter = Router();

// Per IP: slows down password guessing and mass account creation
const loginLimiter = rateLimit({
    windowMs: config.LOGIN_RATE_LIMIT_WINDOW_MS,
    max: config.LOGIN_RATE_LIMIT_MAX,
});
const signupLimiter = rateLimit({
    windowMs: config.LOGIN_RATE_LIMIT_WINDOW_MS,
    max: config.LOGIN_RATE_LIMIT_MAX,
});

authRouter.post("/signup", signupLimiter, validate(signupSchema), signup);
authRouter.post("/login", loginLimiter, validate(loginSchema), login);
authRouter.get("/me", requireAuth, me);
authRouter.post("/logout", logout);
