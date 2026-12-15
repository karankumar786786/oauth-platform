// Every error code the API can return. Values follow RFC 6749 naming (snake_case)
// so OAuth endpoints and our own endpoints share one error format.
export const ERROR_CODES = {
    INVALID_REQUEST: "invalid_request",
    INVALID_CREDENTIALS: "invalid_credentials",
    UNAUTHENTICATED: "unauthenticated",
    FORBIDDEN: "forbidden",
    NOT_FOUND: "not_found",
    EMAIL_ALREADY_EXISTS: "email_already_exists",
    TOO_MANY_REQUESTS: "too_many_requests",
    // sign-in flow
    LOGIN_EXPIRED: "login_expired",
    LOGIN_LOCKED: "login_locked",
    // one-time codes (email/phone verification, password reset)
    INVALID_CODE: "invalid_code",
    SERVER_ERROR: "server_error",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
