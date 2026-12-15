// Preloaded by bun test (see bunfig.toml). Points the service at its own *_test database
// so tests can freely create and wipe data without touching development data.
import { afterAll } from "bun:test";

if (!process.env.MONGO_URI) {
    throw new Error("Set MONGO_URI in apps/identity/.env to run tests");
}

process.env.NODE_ENV = "test";
process.env.MONGO_DB = "latch_identity_test";
// Fixed key for tests; real runs read it from .env
process.env.INTERNAL_API_KEY = "test-internal-key-0123456789abcdef0123456789";
// High limit so normal tests never trip the login/signup rate limiter
process.env.LOGIN_RATE_LIMIT_MAX = "10000";

// Close the server and DB connection once, after every test file has run.
// Imported lazily (not at the top) so src/config.ts only reads env after the lines above.
afterAll(async () => {
    const { stopTestServer } = await import("./helpers");
    await stopTestServer();
});
