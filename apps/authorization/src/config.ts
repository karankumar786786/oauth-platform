import { z } from "zod";

// Authorization service (OAuth 2.0 / OIDC authorization server): clients, consent, codes, tokens.
// All environment variables are validated once at startup; a bad value stops the process.
const envSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4002),
    MONGO_URI: z.string().trim().min(1, "MONGO_URI is required"),
    // This service's own database on the shared cluster
    MONGO_DB: z.string().trim().min(1).default("latch_authz"),

    // Identity service. Authorization never reads identity's database; it asks this API instead.
    IDENTITY_URL: z.url().default("http://localhost:4001"),
    INTERNAL_API_KEY: z.string().min(32, "INTERNAL_API_KEY must be at least 32 characters"),

    // Browser origins allowed to call the cookie-authenticated developer API (until Phase 5)
    ACCOUNTS_ORIGIN: z.url().default("http://localhost:3000"),
    TRUST_PROXY: z.string().default("loopback"),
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
