import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email());
const newPassword = z.string().min(8).max(128);

export const signupSchema = z.object({
    email,
    password: newPassword,
    name: z.string().trim().min(1).max(100).optional(),
});
export type SignupInput = z.infer<typeof signupSchema>;

// Identifier-first sign-in, step 1: which account?
export const loginStartSchema = z.object({ email });
export type LoginStartInput = z.infer<typeof loginStartSchema>;

// Step 2: prove it with a password (passkeys get their own step in Phase 3)
export const loginPasswordSchema = z.object({
    transaction_id: z.string().min(1).max(100),
    password: z.string().min(1).max(128),
});
export type LoginPasswordInput = z.infer<typeof loginPasswordSchema>;

export { email as emailField, newPassword as newPasswordField };

// 6-digit one-time code (spaces allowed, e.g. "123 456")
export const codeSchema = z.object({
    code: z.string().transform((v) => v.replace(/\s+/g, "")).pipe(z.string().regex(/^\d{6}$/, "Enter the 6-digit code")),
});
export type CodeInput = z.infer<typeof codeSchema>;

// Phone numbers in E.164 (+ country code, digits only). Spaces and dashes are stripped first.
export const phoneSchema = z.object({
    phone: z
        .string()
        .transform((v) => v.replace(/[\s()-]/g, ""))
        .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, "Use international format, e.g. +919876543210")),
});
export type PhoneInput = z.infer<typeof phoneSchema>;

// Forgot password
export const recoveryStartSchema = z.object({ email });
export type RecoveryStartInput = z.infer<typeof recoveryStartSchema>;

export const recoveryCompleteSchema = z.object({
    recovery_id: z.string().min(1).max(100),
    code: codeSchema.shape.code,
    new_password: newPassword,
});
export type RecoveryCompleteInput = z.infer<typeof recoveryCompleteSchema>;
