import type { Request, Response } from "express";
import { ERROR_CODES, LOGIN_TRANSACTION_TTL_MS, SESSION_COOKIE } from "@oauth/constants";
import { badRequest, conflict, randomToken, tooManyRequests, unauthorized } from "@oauth/shared";
import type { LoginPasswordInput, LoginStartInput, SignupInput } from "../schemas";
import { LoginTransaction, Session, User } from "../models";
import {
    completeSignIn,
    emailHash,
    hashToken,
    lockSecondsLeft,
    recordFailure,
    recordSuccess,
    securityEvent,
    sendEmail,
    SESSION_COOKIE_OPTIONS,
} from "../lib";
import { issueEmailVerificationCode } from "./verification.controller";

export async function signup(req: Request, res: Response) {
    const { email, password, name } = req.body as SignupInput;
    const passwordHash = await Bun.password.hash(password);

    let user;
    try {
        user = await User.create({ email, passwordHash, name });
    } catch (error) {
        if (isDuplicateKeyError(error)) {
            throw conflict("An account with this email already exists", { code: ERROR_CODES.EMAIL_ALREADY_EXISTS });
        }
        throw error;
    }

    await securityEvent(req, "ACCOUNT_CREATED", { userId: user._id.toString(), email });
    // New accounts are signed in straight away and get a code to confirm their email
    await completeSignIn(req, res, user, { isNewAccount: true });
    await issueEmailVerificationCode(user);

    return res.status(201).json({ id: user._id.toString(), email: user.email, name: user.name });
}

function isDuplicateKeyError(error: unknown): boolean {
    return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

// Identifier-first sign-in, step 1. The response is the same whether or not the email has an
// account, so this endpoint cannot be used to test which emails are registered.
export async function loginStart(req: Request, res: Response) {
    const { email } = req.body as LoginStartInput;
    const user = await User.findOne({ email }).select("_id").lean();

    const transactionId = randomToken(32);
    await LoginTransaction.create({
        _id: transactionId,
        email,
        emailHash: emailHash(email),
        userId: user?._id ?? null,
        expiresAt: new Date(Date.now() + LOGIN_TRANSACTION_TTL_MS),
    });

    return res.json({
        transaction_id: transactionId,
        // Phase 3 adds "passkey" for accounts that have one
        methods: ["password"],
        expires_in: Math.floor(LOGIN_TRANSACTION_TTL_MS / 1000),
    });
}

// A real argon2id hash of a random throwaway password, made once. When the email has no account
// we still verify against it, so "no such user" takes as long as "wrong password".
let dummyHashPromise: Promise<string> | undefined;
function dummyPasswordHash(): Promise<string> {
    dummyHashPromise ??= Bun.password.hash(crypto.randomUUID());
    return dummyHashPromise;
}

// Identifier-first sign-in, step 2: password
export async function loginPassword(req: Request, res: Response) {
    const { transaction_id, password } = req.body as LoginPasswordInput;

    const transaction = await LoginTransaction.findOne({
        _id: transaction_id,
        expiresAt: { $gt: new Date() },
    }).lean();
    if (!transaction) {
        throw badRequest("This sign-in has expired. Enter your email again.", { code: ERROR_CODES.LOGIN_EXPIRED });
    }

    // Locked emails are refused before any password work — real and unknown emails alike
    const secondsLeft = await lockSecondsLeft(transaction.emailHash);
    if (secondsLeft > 0) {
        res.setHeader("Retry-After", secondsLeft);
        throw tooManyRequests(`Too many wrong passwords. Try again in ${Math.ceil(secondsLeft / 60)} minutes.`, {
            code: ERROR_CODES.LOGIN_LOCKED,
        });
    }

    const user = transaction.userId
        ? await User.findById(transaction.userId).select("+passwordHash")
        : null;
    const passwordMatches = await Bun.password.verify(password, user?.passwordHash ?? (await dummyPasswordHash()));

    if (!user || !passwordMatches) {
        const lockedMinutes = await recordFailure(transaction.emailHash);
        await securityEvent(req, "LOGIN_FAILED", { userId: user?._id.toString(), email: transaction.email });
        if (lockedMinutes !== null) {
            await securityEvent(req, "LOGIN_BLOCKED", {
                userId: user?._id.toString(),
                email: transaction.email,
                detail: { minutes: String(lockedMinutes) },
            });
            if (user) await sendEmail(user.email, "login_locked", { minutes: String(lockedMinutes) });
        }
        throw unauthorized("Wrong password. Try again or reset your password.", { code: ERROR_CODES.INVALID_CREDENTIALS });
    }

    // Single use: the same transaction can't be replayed for another session
    await LoginTransaction.deleteOne({ _id: transaction_id });
    await recordSuccess(transaction.emailHash);
    await completeSignIn(req, res, user);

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
        phone: user.phone,
        phoneVerified: user.phoneVerified,
    });
}

export async function logout(req: Request, res: Response) {
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof token === "string" && token.length > 0) {
        const session = await Session.findOneAndDelete({ tokenHash: hashToken(token) }).lean();
        if (session) await securityEvent(req, "LOGOUT", { userId: session.userId.toString() });
    }
    res.clearCookie(SESSION_COOKIE, SESSION_COOKIE_OPTIONS);
    return res.status(204).end();
}
