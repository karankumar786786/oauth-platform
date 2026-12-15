// Browser login session on the auth server (opaque token stored hashed in DB)
export const SESSION_COOKIE = "sid";
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 1 day

// Long-lived random device id (httpOnly cookie). Stored per user only as a hash; lets us
// recognise a returning device without relying on IP or User-Agent, which change often.
export const DEVICE_COOKIE = "did";
export const DEVICE_COOKIE_MAX_AGE_MS = 2 * 365 * 24 * 60 * 60 * 1000; // 2 years

// Identifier-first sign-in: how long the "email entered, now prove it's you" step stays valid
export const LOGIN_TRANSACTION_TTL_MS = 5 * 60 * 1000;

// One-time codes sent by email/SMS
export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
