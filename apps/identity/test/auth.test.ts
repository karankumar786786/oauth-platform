import { beforeAll, describe, expect, test } from "bun:test";
import { Session } from "../src/models";
import { hashToken } from "../src/lib";
import { PASSWORD, TestClient, startTestServer, uniqueEmail } from "./helpers";

let base: string;
beforeAll(async () => {
    base = await startTestServer();
});

describe("POST /api/identity/signup", () => {
    test("creates a user, trims and lowercases the email, never returns the hash", async () => {
        const email = uniqueEmail("Signup");
        const res = await new TestClient(base).post("/api/identity/signup", {
            email: `  ${email.toUpperCase()} `,
            password: PASSWORD,
            name: "Test",
        });
        expect(res.status).toBe(201);
        expect(res.body.email).toBe(email.toLowerCase());
        expect(res.body.id).toBeString();
        expect(res.body.passwordHash).toBeUndefined();
    });

    test("duplicate email → 409 email_already_exists", async () => {
        const client = new TestClient(base);
        const email = uniqueEmail();
        await client.post("/api/identity/signup", { email, password: PASSWORD });
        const res = await client.post("/api/identity/signup", { email, password: PASSWORD });
        expect(res.status).toBe(409);
        expect(res.body.error).toBe("email_already_exists");
    });

    test("invalid body → 400 with field details", async () => {
        const res = await new TestClient(base).post("/api/identity/signup", { email: "nope", password: "1" });
        expect(res.status).toBe(400);
        expect(res.body.error).toBe("invalid_request");
        expect(Object.keys(res.body.details)).toEqual(expect.arrayContaining(["email", "password"]));
    });

    test("malformed JSON → 400, not an HTML error page", async () => {
        const res = await new TestClient(base).request("POST", "/api/identity/signup", {
            rawBody: '{"email":',
            headers: { "content-type": "application/json" },
        });
        expect(res.status).toBe(400);
        expect(res.body.error).toBe("invalid_request");
    });
});

describe("POST /api/identity/login", () => {
    test("correct password → 200 and an HttpOnly, SameSite=Lax session cookie", async () => {
        const client = new TestClient(base);
        const email = uniqueEmail();
        await client.post("/api/identity/signup", { email, password: PASSWORD });

        const res = await client.post("/api/identity/login", { email, password: PASSWORD });
        expect(res.status).toBe(200);
        const cookie = res.headers.getSetCookie().find((c) => c.startsWith("sid="));
        expect(cookie).toBeDefined();
        expect(cookie).toContain("HttpOnly");
        expect(cookie).toContain("SameSite=Lax");
        expect(cookie).toContain("Path=/");
    });

    test("wrong password and unknown email give the exact same 401 body", async () => {
        const client = new TestClient(base);
        const email = uniqueEmail();
        await client.post("/api/identity/signup", { email, password: PASSWORD });

        const wrongPassword = await client.post("/api/identity/login", { email, password: "wrong-password" });
        const unknownEmail = await client.post("/api/identity/login", { email: uniqueEmail("ghost"), password: "wrong-password" });

        expect(wrongPassword.status).toBe(401);
        expect(unknownEmail.status).toBe(401);
        expect(unknownEmail.body).toEqual(wrongPassword.body);
        expect(wrongPassword.body.error).toBe("invalid_credentials");
    });
});

describe("session: /api/identity/me and /api/identity/logout", () => {
    test("full lifecycle: 401 → login → 200 → logout → old cookie 401, session deleted", async () => {
        const client = new TestClient(base);
        const email = uniqueEmail();

        expect((await client.get("/api/identity/me")).status).toBe(401);

        await client.post("/api/identity/signup", { email, password: PASSWORD });
        await client.post("/api/identity/login", { email, password: PASSWORD });
        const token = client.sessionCookie!;
        expect(token).toBeString();

        const me = await client.get("/api/identity/me");
        expect(me.status).toBe(200);
        expect(me.body).toEqual({ id: expect.any(String), email, emailVerified: false });

        const logout = await client.post("/api/identity/logout");
        expect(logout.status).toBe(204);
        expect(logout.body).toBeUndefined();

        // the server-side session is gone, so even a stolen copy of the cookie is useless now
        expect(await Session.countDocuments({ tokenHash: hashToken(token) })).toBe(0);
        const replay = new TestClient(base);
        replay.setCookie("sid", token);
        expect((await replay.get("/api/identity/me")).status).toBe(401);
    });

    test("fake cookie → 401 and the bad cookie is cleared", async () => {
        const client = new TestClient(base);
        client.setCookie("sid", "fake123");
        const res = await client.get("/api/identity/me");
        expect(res.status).toBe(401);
        expect(res.headers.getSetCookie().some((c) => c.startsWith("sid=;"))).toBeTrue();
    });

    test("logout without a session still → 204", async () => {
        expect((await new TestClient(base).post("/api/identity/logout")).status).toBe(204);
    });
});
