import { connectMongo, disconnectMongo, mongoose, resetTestDatabase } from "@oauth/mongo";
import { LoginThrottle, LoginTransaction, OneTimeCode, RecoveryRequest, Session, User } from "../src/models";
import { app } from "../src/app";
import { config } from "../src/config";
import { TestClient, listenOnRandomPort } from "@oauth/shared/testing";
import { TOPICS } from "@oauth/events";
import { events } from "../src/lib";

export { TestClient };

let running: Awaited<ReturnType<typeof listenOnRandomPort>> | undefined;

// Connects to the test DB, wipes it, and starts the app on a random free port.
// Safe to call from every test file: it only does the work once per run.
export async function startTestServer(): Promise<string> {
    if (running) return running.baseUrl;

    await connectMongo(config.MONGO_URI, config.MONGO_DB);
    // Refuses anything but a *_test database, empties it, and builds unique/TTL indexes
    await resetTestDatabase([User, Session, LoginTransaction, LoginThrottle, OneTimeCode, RecoveryRequest]);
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

// Signs up a fresh user. Signup signs the new account in, so the client holds its session.
export async function loggedInClient(base: string, prefix = "user"): Promise<{ client: TestClient; email: string }> {
    const client = new TestClient(base);
    const email = uniqueEmail(prefix);
    const res = await client.post("/api/identity/signup", { email, password: PASSWORD });
    if (res.status !== 201) throw new Error(`signup failed in test helper: ${res.status}`);
    return { client, email };
}

// Identifier-first sign-in: step 1 (email) then step 2 (password). Returns the step-2 response.
export async function signIn(client: TestClient, email: string, password = PASSWORD) {
    const start = await client.post("/api/identity/login/start", { email });
    if (start.status !== 200) throw new Error(`login/start failed: ${start.status}`);
    return client.post("/api/identity/login/password", { transaction_id: start.body.transaction_id, password });
}

// The most recent email of a template sent to an address (read from the in-memory event bus)
export function lastEmail(to: string, template: string) {
    return events
        .messages(TOPICS.NOTIFY_EMAIL)
        .filter((m) => m.payload.to === to && m.payload.template === template)
        .at(-1)?.payload;
}

export function lastSms(to: string) {
    return events.messages(TOPICS.NOTIFY_SMS).filter((m) => m.payload.to === to).at(-1)?.payload;
}

export function securityEventsFor(userId: string) {
    return events.messages(TOPICS.SECURITY_EVENTS).filter((m) => m.payload.user_id === userId).map((m) => m.payload.type);
}
