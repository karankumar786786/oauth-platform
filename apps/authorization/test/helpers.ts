import { connectMongo, disconnectMongo, resetTestDatabase } from "@oauth/mongo";
import { SESSION_COOKIE } from "@oauth/constants";
import { TestClient, listenOnRandomPort } from "@oauth/shared/testing";
import { Client } from "../src/models";
import { app } from "../src/app";
import { config } from "../src/config";
import { clearSessionCache } from "../src/lib";
import { fakeIdentity } from "./setup";

export { TestClient, fakeIdentity };

let running: Awaited<ReturnType<typeof listenOnRandomPort>> | undefined;

// Connects to the test DB, wipes it, and starts the app on a random free port (once per run)
export async function startTestServer(): Promise<string> {
    if (running) return running.baseUrl;
    await connectMongo(config.MONGO_URI, config.MONGO_DB);
    await resetTestDatabase([Client]);
    running = await listenOnRandomPort(app);
    return running.baseUrl;
}

export async function stopTestServer() {
    if (!running) return;
    await running.stop();
    running = undefined;
    await disconnectMongo();
}

// A client holding the session cookie of a freshly "signed in" user (via the fake identity)
export function signedInClient(base: string, prefix = "user") {
    const session = fakeIdentity.signIn(prefix);
    const client = new TestClient(base);
    client.setCookie(SESSION_COOKIE, session.sessionToken);
    return { client, ...session };
}

export function signOut(sessionToken: string) {
    fakeIdentity.signOut(sessionToken);
    clearSessionCache();
}
