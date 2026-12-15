import { z } from "zod";

// Identity service (authentication server): accounts, credentials, sessions.
// All environment variables are validated once at startup; a bad value stops the process.
const envSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4001),
    MONGO_URI: z.string().trim().min(1, "MONGO_URI is required"),
    // This service's own database on the shared cluster
    MONGO_DB: z.string().trim().min(1).default("latch_identity"),

    // Origin of the accounts-web frontend (Next.js), which proxies /api/identity/* here.
    // Allowed as a request Origin by the CSRF check.
    ACCOUNTS_ORIGIN: z.url().default("http://localhost:3000"),
    // Express "trust proxy": which proxies may set X-Forwarded-For ("loopback" = Next.js on this machine)
    TRUST_PROXY: z.string().default("loopback"),

    // Shared secret other services (authorization) use to call /internal/*
    INTERNAL_API_KEY: z.string().min(32, "INTERNAL_API_KEY must be at least 32 characters"),

    // Where events go. "memory" = in-process (dev and tests); "kafka" arrives in Phase 2.
    EVENT_BUS: z.enum(["memory"]).default("memory"),

    // Lock sign-in for an email after this many wrong passwords in a row...
    LOGIN_LOCK_THRESHOLD: z.coerce.number().int().positive().default(5),
    // ...for this long, doubling on each repeat lock (capped at 24 h)
    LOGIN_LOCK_BASE_MINUTES: z.coerce.number().int().positive().default(15),

    LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
    LOGIN_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
});

function loadConfig() {
    const result = envSchema.safeParse(process.env);
    if (!result.success) {
        console.error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
        process.exit(1);
    }
    const env = result.data;
    return {
        ...env,
        isProduction: env.NODE_ENV === "production",
        allowedOrigins: new Set([new URL(env.ACCOUNTS_ORIGIN).origin]),
    };
}

export const config = loadConfig();
export type Config = typeof config;
