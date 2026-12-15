import { Router } from "express";
import { rateLimit, validate } from "@oauth/shared";
import { MongoRateLimitStore } from "@oauth/mongo";
import { signup, login, me, logout } from "../controllers";
import { requireAuth } from "../middleware";
import { signupSchema, loginSchema } from "../schemas";
import { config } from "../config";

export const authRouter = Router();

// Counters live in MongoDB, so every identity instance shares them (replaces Redis)
const store = new MongoRateLimitStore();

// Per IP: slows down password guessing and mass account creation
const loginLimiter = rateLimit({
    store,
    name: "login",
    windowMs: config.LOGIN_RATE_LIMIT_WINDOW_MS,
    max: config.LOGIN_RATE_LIMIT_MAX,
});
const signupLimiter = rateLimit({
    store,
    name: "signup",
    windowMs: config.LOGIN_RATE_LIMIT_WINDOW_MS,
    max: config.LOGIN_RATE_LIMIT_MAX,
});

authRouter.post("/signup", signupLimiter, validate(signupSchema), signup);
authRouter.post("/login", loginLimiter, validate(loginSchema), login);
authRouter.get("/me", requireAuth, me);
authRouter.post("/logout", logout);
