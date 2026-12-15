import { beforeAll, describe, expect, test } from "bun:test";
import express from "express";
import { MemoryRateLimitStore, errorHandler, rateLimit } from "@oauth/shared";
import { MongoRateLimitStore } from "@oauth/mongo";
import { config } from "../src/config";
import { PASSWORD, TestClient, loggedInClient, startTestServer, uniqueEmail } from "./helpers";

let base: string;
beforeAll(async () => {
    base = await startTestServer();
});

describe("CSRF protection on /api/identity", () => {
    test("POST from a foreign Origin → 403, and the session survives", async () => {
        const { client } = await loggedInClient(base);
        const res = await client.request("POST", "/api/identity/logout", {
            headers: { origin: "https://evil.example" },
        });
        expect(res.status).toBe(403);
        expect((await client.get("/api/identity/me")).status).toBe(200);
    });

    test("allowed Origin (accounts-web) passes", async () => {
        const client = new TestClient(base);
        const res = await client.request("POST", "/api/identity/signup", {
            headers: { origin: config.ACCOUNTS_ORIGIN },
            json: { email: uniqueEmail(), password: PASSWORD },
        });
        expect(res.status).toBe(201);
    });

    test("form-encoded body (what an HTML <form> sends) → 400", async () => {
        const res = await new TestClient(base).request("POST", "/api/identity/login", {
            headers: { "content-type": "application/x-www-form-urlencoded" },
            rawBody: "email=a%40b.com&password=x",
        });
        expect(res.status).toBe(400);
        expect(res.body.error_description).toContain("application/json");
    });

    test("GET is not affected", async () => {
        const res = await new TestClient(base).request("GET", "/health", { headers: { origin: "https://evil.example" } });
        expect(res.status).toBe(200);
    });
});

// Runs the shared limiter against any store on a throwaway express app
async function limiterStatuses(store: MemoryRateLimitStore | MongoRateLimitStore, name: string) {
    const app = express();
    app.post("/limited", rateLimit({ store, name, windowMs: 60_000, max: 3 }), (_req, res) => {
        res.json({ ok: true });
    });
    app.use(errorHandler);
    const server = app.listen(0);
    await new Promise<void>((r) => server.once("listening", () => r()));
    const port = (server.address() as { port: number }).port;

    const statuses: number[] = [];
    let last: Response | undefined;
    for (let i = 0; i < 5; i++) {
        last = await fetch(`http://127.0.0.1:${port}/limited`, { method: "POST" });
        statuses.push(last.status);
    }
    server.close();
    return { statuses, last: last! };
}

describe("rate limiter", () => {
    test("memory store: `max` per window, then 429 with Retry-After", async () => {
        const { statuses, last } = await limiterStatuses(new MemoryRateLimitStore(), "mem");
        expect(statuses).toEqual([200, 200, 200, 429, 429]);
        expect(Number(last.headers.get("retry-after"))).toBeGreaterThan(0);
        expect((await last.json()).error).toBe("too_many_requests");
    });

    test("Mongo store: same behaviour, counters shared through the database", async () => {
        const { statuses } = await limiterStatuses(new MongoRateLimitStore(), `mongo-${Date.now()}`);
        expect(statuses).toEqual([200, 200, 200, 429, 429]);
    });
});

describe("internal API (service-to-service)", () => {
    const internal = (key?: string) => ({ authorization: `Internal ${key ?? config.INTERNAL_API_KEY}` });

    test("without the key → 401", async () => {
        const res = await new TestClient(base).request("POST", "/internal/sessions/resolve", {
            json: { session_token: "x" },
        });
        expect(res.status).toBe(401);
    });

    test("wrong key → 401", async () => {
        const res = await new TestClient(base).request("POST", "/internal/sessions/resolve", {
            headers: internal("wrong-key-wrong-key-wrong-key-wrong-key"),
            json: { session_token: "x" },
        });
        expect(res.status).toBe(401);
    });

    test("resolves a live session to its user, and a dead one to active:false", async () => {
        const { client, email } = await loggedInClient(base);
        const token = client.sessionCookie!;

        const live = await new TestClient(base).request("POST", "/internal/sessions/resolve", {
            headers: internal(),
            json: { session_token: token },
        });
        expect(live.status).toBe(200);
        expect(live.body.active).toBeTrue();
        expect(live.body.user_id).toBeString();
        expect(live.body.auth_time).toBeNumber();

        const user = await new TestClient(base).request("GET", `/internal/users/${live.body.user_id}`, {
            headers: internal(),
        });
        expect(user.body).toEqual({ id: live.body.user_id, email, email_verified: false });

        await client.post("/api/identity/logout");
        const dead = await new TestClient(base).request("POST", "/internal/sessions/resolve", {
            headers: internal(),
            json: { session_token: token },
        });
        expect(dead.body).toEqual({ active: false });
    });

    test("unknown or malformed user id → 404", async () => {
        for (const id of ["000000000000000000000000", "aaaaaaaaaaaa", "nope"]) {
            const res = await new TestClient(base).request("GET", `/internal/users/${id}`, { headers: internal() });
            expect(res.status).toBe(404);
        }
    });
});

describe("misc", () => {
    test("unknown route → 404 JSON", async () => {
        const res = await new TestClient(base).get("/definitely-not-here");
        expect(res.status).toBe(404);
        expect(res.body.error).toBe("not_found");
    });

    test("developer apps no longer live in identity", async () => {
        const { client } = await loggedInClient(base);
        expect((await client.get("/api/dev/apps")).status).toBe(404);
    });
});
