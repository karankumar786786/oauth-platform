export const CLIENT_TYPES = {
    CONFIDENTIAL: "confidential",
    PUBLIC: "public",
} as const;

export type ClientType = (typeof CLIENT_TYPES)[keyof typeof CLIENT_TYPES];

export const MAX_REDIRECT_URIS = 10;
