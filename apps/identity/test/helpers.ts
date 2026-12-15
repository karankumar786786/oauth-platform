import { connectMongo, disconnectMongo, mongoose, resetTestDatabase } from "@oauth/mongo";
import { Session, User } from "../src/models";
import { app } from "../src/app";
import { config } from "../src/config";
import { TestClient, listenOnRandomPort } from "@oauth/shared/testing";

export { TestClient };

let running: Awaited<ReturnType<typeof listenOnRandomPort>> | undefined;

// Connects to the test DB, wipes it, and starts the app on a random free port.
// Safe to call from every test file: it only does the work once per run.
export async function startTestServer(): Promise<string> {
    if (running) return running.baseUrl;

    await connectMongo(config.MONGO_URI, config.MONGO_DB);
    // Refuses anything but a *_test database, empties it, and builds unique/TTL indexes
    await resetTestDatabase([User, Session]);
    await mongoose.connection.collection("rateLimits").deleteMany({});

    running = await listenOnRandomPort(app);
    return running.baseUrl;
}

export async function stopTestServer() {
    if (!running) return;
    await running.stop();
    running = undefined;
    await disconnectMongo();
}

let counter = 0;
// Unique email per call so tests never collide with each other
export function uniqueEmail(prefix = "user"): string {
    counter += 1;
    return `${prefix}.${Date.now()}.${counter}@example.com`;
}

export const PASSWORD = "password123";

// Signs up + logs in a fresh user and returns a client holding their session cookie
export async function loggedInClient(base: string, prefix = "user"): Promise<{ client: TestClient; email: string }> {
    const client = new TestClient(base);
    const email = uniqueEmail(prefix);
    await client.post("/api/identity/signup", { email, password: PASSWORD });
    const res = await client.post("/api/identity/login", { email, password: PASSWORD });
    if (res.status !== 200) throw new Error(`login failed in test helper: ${res.status}`);
    return { client, email };
}
