import { beforeAll, describe, expect, test } from "bun:test";
import express from "express";
import { errorHandler } from "@oauth/shared";
import { rateLimit } from "../src/middleware";
import { config } from "../src/config";
import { TestClient, loggedInClient, startTestServer } from "./helpers";

let base: string;
beforeAll(async () => {
    base = await startTestServer();
});

describe("CSRF protection on /api", () => {
    test("POST from a foreign Origin → 403", async () => {
        const { client } = await loggedInClient(base);
        const res = await client.request("POST", "/api/auth/logout", {
            headers: { origin: "https://evil.example" },
        });
        expect(res.status).toBe(403);
        // and the session survived the attack
        expect((await client.get("/api/auth/me")).status).toBe(200);
    });

    test("allowed Origin (the UI) passes", async () => {
        const { client } = await loggedInClient(base);
        const res = await client.request("POST", "/api/dev/apps", {
            headers: { origin: config.UI_ORIGIN },
            json: { name: "x", type: "public", redirect_uris: ["https://a.example/cb"] },
        });
        expect(res.status).toBe(201);
    });

    test("form-encoded body (what an HTML <form> sends) → 400", async () => {
        const { client } = await loggedInClient(base);
        const res = await client.request("POST", "/api/dev/apps", {
            headers: { "content-type": "application/x-www-form-urlencoded" },
            rawBody: "name=x&type=public",
        });
        expect(res.status).toBe(400);
        expect(res.body.error_description).toContain("application/json");
    });

    test("GET is not affected", async () => {
        const res = await new TestClient(base).request("GET", "/health", { headers: { origin: "https://evil.example" } });
        expect(res.status).toBe(200);
    });
});

describe("rate limiter", () => {
    test("allows `max` requests per window, then 429 with Retry-After", async () => {
        const app = express();
        app.post("/limited", rateLimit({ windowMs: 60_000, max: 3 }), (_req, res) => {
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

        expect(statuses).toEqual([200, 200, 200, 429, 429]);
        expect(Number(last!.headers.get("retry-after"))).toBeGreaterThan(0);
        expect((await last!.json()).error).toBe("too_many_requests");
    });
});

describe("misc", () => {
    test("unknown route → 404 JSON", async () => {
        const res = await new TestClient(base).get("/definitely-not-here");
        expect(res.status).toBe(404);
        expect(res.body.error).toBe("not_found");
    });

    test("old root routes are gone (moved under /api)", async () => {
        const res = await new TestClient(base).post("/login", { email: "a@b.com", password: "x" });
        expect(res.status).toBe(404);
    });
});
