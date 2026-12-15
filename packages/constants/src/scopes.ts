// Scopes a client app can request (used from Step 3 onwards)
export const SCOPES = {
    OPENID: "openid",
    PROFILE: "profile",
    EMAIL: "email",
} as const;

export type Scope = (typeof SCOPES)[keyof typeof SCOPES];

export const SUPPORTED_SCOPES: readonly Scope[] = Object.values(SCOPES);
