import type { ErrorCode } from "@oauth/constants";

// One error shape for the whole server, matching RFC 6749 section 5.2
// so /oauth/token can use it too. Success responses are sent as-is (no wrapper).
export type ErrorBody = {
    error: ErrorCode;
    error_description?: string;
    details?: unknown;
};
