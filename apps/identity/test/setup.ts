// Preloaded by bun test (see bunfig.toml). Points the app at a separate test database
// so tests can freely create and wipe data without touching development data.
import { afterAll } from "bun:test";

function testDatabaseUri(): string {
    if (process.env.MONGO_URI_TEST) {
        return process.env.MONGO_URI_TEST;
    }
    const devUri = process.env.MONGO_URI;
    if (!devUri) {
        throw new Error("Set MONGO_URI (or MONGO_URI_TEST) in apps/auth-server/.env to run tests");
    }
    // Same cluster and credentials, different database: .../oauth → .../oauth_test
    const url = new URL(devUri);
    url.pathname = "/oauth_test";
    return url.toString();
}

process.env.NODE_ENV = "test";
process.env.MONGO_URI = testDatabaseUri();
// High limit so normal tests never trip the login/signup rate limiter
process.env.LOGIN_RATE_LIMIT_MAX = "10000";

// Close the server and DB connection once, after every test file has run.
// Imported lazily (not at the top) so src/config.ts only reads env after the lines above.
afterAll(async () => {
    const { stopTestServer } = await import("./helpers");
    await stopTestServer();
});
