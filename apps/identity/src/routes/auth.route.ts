import { Router } from "express";
import { rateLimit, validate } from "@oauth/shared";
import { MongoRateLimitStore } from "@oauth/mongo";
import {
    signup,
    loginStart,
    loginPassword,
    me,
    logout,
    resendEmailVerification,
    verifyEmail,
    startPhoneVerification,
    verifyPhone,
    startRecovery,
    completeRecovery,
} from "../controllers";
import { requireAuth } from "../middleware";
import {
    codeSchema,
    loginPasswordSchema,
    loginStartSchema,
    phoneSchema,
    recoveryCompleteSchema,
    recoveryStartSchema,
    signupSchema,
} from "../schemas";
import { config } from "../config";

export const authRouter = Router();

// Counters live in MongoDB, so every identity instance shares them (replaces Redis)
const store = new MongoRateLimitStore();
const perIp = (name: string) =>
    rateLimit({ store, name, windowMs: config.LOGIN_RATE_LIMIT_WINDOW_MS, max: config.LOGIN_RATE_LIMIT_MAX });
// Sending email/SMS costs money and can be used to spam someone: a few per hour per account
const perUserSends = (name: string) =>
    rateLimit({ store, name, windowMs: 60 * 60 * 1000, max: 5, key: (req) => req.user?.id ?? req.ip ?? "unknown" });

// Account + identifier-first sign-in
authRouter.post("/signup", perIp("signup"), validate(signupSchema), signup);
authRouter.post("/login/start", perIp("login-start"), validate(loginStartSchema), loginStart);
authRouter.post("/login/password", perIp("login"), validate(loginPasswordSchema), loginPassword);
authRouter.get("/me", requireAuth, me);
authRouter.post("/logout", logout);

// Email and phone verification (signed-in users)
authRouter.post("/email/verification", requireAuth, perUserSends("email-code"), resendEmailVerification);
authRouter.post("/email/verify", requireAuth, validate(codeSchema), verifyEmail);
authRouter.post("/phone", requireAuth, perUserSends("sms-code"), validate(phoneSchema), startPhoneVerification);
authRouter.post("/phone/verify", requireAuth, validate(codeSchema), verifyPhone);

// Forgot password (signed-out). Per IP, like sign-in: each start may send an email.
authRouter.post("/recovery/start", perIp("recovery-start"), validate(recoveryStartSchema), startRecovery);
authRouter.post("/recovery/complete", perIp("recovery"), validate(recoveryCompleteSchema), completeRecovery);
