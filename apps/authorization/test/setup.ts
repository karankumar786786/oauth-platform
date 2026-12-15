// Preloaded by bun test (see bunfig.toml). Starts a fake identity service and points the
// authorization service at it and at its own *_test database, before src/config.ts is read.
import { afterAll } from "bun:test";
import { FakeIdentity } from "./fake-identity";

if (!process.env.MONGO_URI) {
    throw new Error("Set MONGO_URI in apps/authorization/.env to run tests");
}

const INTERNAL_API_KEY = "test-internal-key-0123456789abcdef0123456789";

export const fakeIdentity = new FakeIdentity(INTERNAL_API_KEY);
const identityServer = await fakeIdentity.start();

process.env.NODE_ENV = "test";
process.env.MONGO_DB = "latch_authz_test";
process.env.INTERNAL_API_KEY = INTERNAL_API_KEY;
process.env.IDENTITY_URL = identityServer.baseUrl;

afterAll(async () => {
    const { stopTestServer } = await import("./helpers");
    await stopTestServer();
    await identityServer.stop();
});
