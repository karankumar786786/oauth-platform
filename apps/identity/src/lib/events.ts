import type { Request } from "express";
import { MemoryEventBus, TOPICS, attachConsoleNotifier, type EmailNotification, type SecurityEvent, type SmsNotification } from "@oauth/events";
import { sha256 } from "@oauth/shared";
import { config } from "../config";
import { currentDeviceHash } from "./device";

// The identity service's event bus. In-memory for now; Phase 2 swaps in Kafka here only.
export const events = new MemoryEventBus("identity");

// Until the notifier service exists, print emails/SMS in this terminal (not during tests)
if (config.NODE_ENV !== "test") {
    attachConsoleNotifier(events);
}

export function emailHash(email: string): string {
    return sha256(email.trim().toLowerCase());
}

// Publishes a security event with the request's context (IP, device, user agent) filled in
export function securityEvent(
    req: Request,
    type: SecurityEvent["type"],
    fields: { userId?: string; email?: string; detail?: Record<string, string> } = {},
) {
    return events.publish(TOPICS.SECURITY_EVENTS, {
        type,
        user_id: fields.userId,
        email_hash: fields.email ? emailHash(fields.email) : undefined,
        ip: req.ip,
        device_hash: currentDeviceHash(req),
        user_agent: req.get("user-agent")?.slice(0, 400),
        detail: fields.detail,
    });
}

export function sendEmail(to: string, template: EmailNotification["template"], data: Record<string, string>) {
    return events.publish(TOPICS.NOTIFY_EMAIL, { to, template, data });
}

export function sendSms(to: string, template: SmsNotification["template"], data: Record<string, string>) {
    return events.publish(TOPICS.NOTIFY_SMS, { to, template, data });
}
