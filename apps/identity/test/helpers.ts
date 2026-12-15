import { Client, Session, User, connectDB, currentDatabaseName, disconnectDB } from "@oauth/db";
import { app } from "../src/app";
import { config } from "../src/config";

// Typed from app.listen itself, so it always matches whichever http types Express uses
let server: ReturnType<typeof app.listen> | undefined;
let baseUrl = "";

// Connects to the test DB, wipes it, and starts the app on a random free port.
// Safe to call from every test file: it only does the work once per run.
export async function startTestServer(): Promise<string> {
    if (server) return baseUrl;

    await connectDB(config.MONGO_URI);

    const dbName = currentDatabaseName();
    if (!dbName?.endsWith("_test")) {
        throw new Error(`Refusing to wipe database "${dbName}": tests only run against a *_test database`);
    }

    await Promise.all([User.deleteMany({}), Session.deleteMany({}), Client.deleteMany({})]);
    // Make sure unique / TTL indexes exist before tests rely on them (e.g. duplicate email → 409)
    await Promise.all([User.init(), Session.init(), Client.init()]);

    const listening = app.listen(0);
    await new Promise<void>((resolve) => listening.once("listening", () => resolve()));
    server = listening;
    const address = listening.address();
    if (!address || typeof address === "string") throw new Error("Could not read test server port");
    baseUrl = `http://127.0.0.1:${address.port}`;
    return baseUrl;
}

export async function stopTestServer() {
    if (!server) return;
    await new Promise<void>((resolve) => server!.close(() => resolve()));
    server = undefined;
    await disconnectDB();
}

export type ApiResponse = {
    status: number;
    body: any;
    headers: Headers;
};

// A tiny HTTP client that keeps cookies between calls, like a browser would.
export class TestClient {
    private cookies = new Map<string, string>();

    constructor(private readonly base: string) {}

    get sessionCookie(): string | undefined {
        return this.cookies.get("sid");
    }

    setCookie(name: string, value: string) {
        this.cookies.set(name, value);
    }

    async request(
        method: string,
        path: string,
        options: { json?: unknown; headers?: Record<string, string>; rawBody?: string } = {},
    ): Promise<ApiResponse> {
        const headers: Record<string, string> = { ...options.headers };
        if (this.cookies.size > 0) {
            headers.cookie = [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
        }

        let body: string | undefined = options.rawBody;
        if (options.json !== undefined) {
            headers["content-type"] ??= "application/json";
            body = JSON.stringify(options.json);
        }

        const res = await fetch(`${this.base}${path}`, { method, headers, body, redirect: "manual" });

        for (const setCookie of res.headers.getSetCookie()) {
            const [pair = ""] = setCookie.split(";");
            const eq = pair.indexOf("=");
            const name = pair.slice(0, eq).trim();
            const value = pair.slice(eq + 1).trim();
            if (value === "" || /expires=thu, 01 jan 1970/i.test(setCookie)) this.cookies.delete(name);
            else this.cookies.set(name, value);
        }

        const text = await res.text();
        let parsed: unknown = text;
        try {
            parsed = text ? JSON.parse(text) : undefined;
        } catch {
            // not JSON, keep text
        }
        return { status: res.status, body: parsed, headers: res.headers };
    }

    get(path: string) {
        return this.request("GET", path);
    }
    post(path: string, json?: unknown) {
        return this.request("POST", path, json === undefined ? {} : { json });
    }
    patch(path: string, json: unknown) {
        return this.request("PATCH", path, { json });
    }
    delete(path: string) {
        return this.request("DELETE", path);
    }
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
    await client.post("/api/auth/signup", { email, password: PASSWORD });
    const res = await client.post("/api/auth/login", { email, password: PASSWORD });
    if (res.status !== 200) throw new Error(`login failed in test helper: ${res.status}`);
    return { client, email };
}
