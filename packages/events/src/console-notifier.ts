import type { EventBus } from "./bus";
import { TOPICS, type EmailNotification, type SmsNotification } from "./schemas";

// Human-readable text for each template. The real notifier service (Phase 2) will reuse this.
export function renderEmail({ template, data }: EmailNotification): { subject: string; body: string } {
    switch (template) {
        case "email_verification_code":
            return { subject: "Your verification code", body: `Your code is ${data.code}. It expires in 10 minutes.` };
        case "password_reset_code":
            return {
                subject: "Reset your password",
                body: `Your code is ${data.code}. It expires in 10 minutes. If you didn't ask for this, you can ignore this email.`,
            };
        case "new_device_login":
            return {
                subject: "New sign-in to your account",
                body: `Your account was just used to sign in on a new device (${data.device ?? "unknown device"}) from ${data.ip ?? "an unknown network"}. If this wasn't you, reset your password now.`,
            };
        case "login_locked":
            return {
                subject: "Sign-in paused after failed attempts",
                body: `We paused sign-in to your account for ${data.minutes} minutes after several wrong passwords. If this wasn't you, consider resetting your password.`,
            };
    }
}

export function renderSms({ template, data }: SmsNotification): string {
    switch (template) {
        case "phone_verification_code":
            return `Your verification code is ${data.code}. It expires in 10 minutes.`;
    }
}

// Development stand-in for the notifier service: prints emails and SMS to the terminal.
export function attachConsoleNotifier(bus: EventBus) {
    bus.subscribe(TOPICS.NOTIFY_EMAIL, ({ payload }) => {
        const { subject, body } = renderEmail(payload);
        console.log(`\n✉️  EMAIL to ${payload.to}\n   Subject: ${subject}\n   ${body}\n`);
    });
    bus.subscribe(TOPICS.NOTIFY_SMS, ({ payload }) => {
        console.log(`\n📱 SMS to ${payload.to}\n   ${renderSms(payload)}\n`);
    });
}
