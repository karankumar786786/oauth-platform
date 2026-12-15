import { z } from "zod";

// Contract for every message that crosses a service boundary. Producers validate before
// publishing and consumers validate after receiving, so a bad message fails loudly at the edge.
// (The old Java project used Avro + schema registry for this; Zod gives the same contract in TS.)

export const TOPICS = {
    SECURITY_EVENTS: "security.events",
    NOTIFY_EMAIL: "notify.email",
    NOTIFY_SMS: "notify.sms",
} as const;

export type Topic = (typeof TOPICS)[keyof typeof TOPICS];

// What happened to an account. Mirrors the old project's Event enum, renamed for clarity.
export const SECURITY_EVENT_TYPES = [
    "ACCOUNT_CREATED",
    "LOGIN_SUCCEEDED",
    "LOGIN_FAILED",
    "LOGIN_BLOCKED",
    "NEW_DEVICE_LOGIN",
    "LOGOUT",
    "EMAIL_VERIFIED",
    "PHONE_VERIFIED",
    "PASSWORD_RESET_REQUESTED",
    "PASSWORD_RESET_COMPLETED",
    "PASSWORD_CHANGED",
] as const;

export const securityEventSchema = z.object({
    type: z.enum(SECURITY_EVENT_TYPES),
    // missing when the email is unknown (e.g. failed login for an account that doesn't exist)
    user_id: z.string().optional(),
    // sha256 of the normalised email: lets the monitor group attempts without storing the address
    email_hash: z.string().optional(),
    ip: z.string().optional(),
    device_hash: z.string().optional(),
    user_agent: z.string().max(400).optional(),
    detail: z.record(z.string(), z.string()).optional(),
});

export const EMAIL_TEMPLATES = [
    "email_verification_code",
    "password_reset_code",
    "new_device_login",
    "login_locked",
] as const;

export const emailNotificationSchema = z.object({
    to: z.email(),
    template: z.enum(EMAIL_TEMPLATES),
    data: z.record(z.string(), z.string()),
});

export const SMS_TEMPLATES = ["phone_verification_code"] as const;

export const smsNotificationSchema = z.object({
    // E.164, e.g. +919876543210
    to: z.string().regex(/^\+[1-9]\d{7,14}$/),
    template: z.enum(SMS_TEMPLATES),
    data: z.record(z.string(), z.string()),
});

export const payloadSchemas = {
    [TOPICS.SECURITY_EVENTS]: securityEventSchema,
    [TOPICS.NOTIFY_EMAIL]: emailNotificationSchema,
    [TOPICS.NOTIFY_SMS]: smsNotificationSchema,
} as const;

export type PayloadFor<T extends Topic> = z.infer<(typeof payloadSchemas)[T]>;

// Every message travels in the same envelope; event_id makes consumers idempotent
export type Envelope<T extends Topic> = {
    event_id: string;
    topic: T;
    source: string;
    occurred_at: string;
    payload: PayloadFor<T>;
};

export type SecurityEvent = PayloadFor<typeof TOPICS.SECURITY_EVENTS>;
export type EmailNotification = PayloadFor<typeof TOPICS.NOTIFY_EMAIL>;
export type SmsNotification = PayloadFor<typeof TOPICS.NOTIFY_SMS>;
