import { beforeAll, describe, expect, test } from "bun:test";
import { DEVICE_COOKIE } from "@oauth/constants";
import { LoginThrottle, Session } from "../src/models";
import { emailHash, hashToken } from "../src/lib";
import {
    PASSWORD,
    TestClient,
    lastEmail,
    loggedInClient,
    securityEventsFor,
    signIn,
    startTestServer,
    uniqueEmail,
} from "./helpers";

let base: string;
beforeAll(async () => {
    base = await startTestServer();
});

describe("POST /api/identity/signup", () => {
    test("creates the account, signs it in, sets a device cookie and emails a verification code", async () => {
        const client = new TestClient(base);
        const email = uniqueEmail("Signup").toLowerCase();
        const res = await client.post("/api/identity/signup", { email: `  ${email.toUpperCase()} `, password: PASSWORD, name: "Test" });

        expect(res.status).toBe(201);
        expect(res.body.email).toBe(email);
        expect(res.body.passwordHash).toBeUndefined();
        expect(client.sessionCookie).toBeString();
        expect(res.headers.getSetCookie().some((c) => c.startsWith(`${DEVICE_COOKIE}=`) && c.includes("HttpOnly"))).toBeTrue();

        expect(lastEmail(email, "email_verification_code")?.data.code).toMatch(/^\d{6}$/);
        // a brand-new account is not alerted about its own "new device"
        expect(lastEmail(email, "new_device_login")).toBeUndefined();
        expect(securityEventsFor(res.body.id)).toEqual(expect.arrayContaining(["ACCOUNT_CREATED", "LOGIN_SUCCEEDED"]));
        expect((await client.get("/api/identity/me")).status).toBe(200);
    });

    test("duplicate email → 409", async () => {
        const { email } = await loggedInClient(base);
        const res = await new TestClient(base).post("/api/identity/signup", { email, password: PASSWORD });
        expect(res.status).toBe(409);
        expect(res.body.error).toBe("email_already_exists");
    });

    test("invalid body → 400 with field details; malformed JSON → 400", async () => {
        const bad = await new TestClient(base).post("/api/identity/signup", { email: "nope", password: "1" });
        expect(bad.status).toBe(400);
        expect(Object.keys(bad.body.details)).toEqual(expect.arrayContaining(["email", "password"]));

        const malformed = await new TestClient(base).request("POST", "/api/identity/signup", {
            rawBody: '{"email":',
            headers: { "content-type": "application/json" },
        });
        expect(malformed.status).toBe(400);
    });
});

describe("identifier-first sign-in", () => {
    test("step 1 looks the same for a registered and an unknown email", async () => {
        const { email } = await loggedInClient(base);
        const known = await new TestClient(base).post("/api/identity/login/start", { email });
        const unknown = await new TestClient(base).post("/api/identity/login/start", { email: uniqueEmail("ghost") });

        expect(known.status).toBe(200);
        expect(unknown.status).toBe(200);
        expect(Object.keys(known.body).sort()).toEqual(Object.keys(unknown.body).sort());
        expect(known.body.methods).toEqual(unknown.body.methods);
        expect(known.body.transaction_id).not.toBe(unknown.body.transaction_id);
    });

    test("step 2 with the right password → session; the transaction can't be reused", async () => {
        const { email } = await loggedInClient(base);
        const client = new TestClient(base);
        const start = await client.post("/api/identity/login/start", { email });
        const body = { transaction_id: start.body.transaction_id, password: PASSWORD };

        const ok = await client.post("/api/identity/login/password", body);
        expect(ok.status).toBe(200);
        expect(ok.body.email).toBe(email);
        const cookie = ok.headers.getSetCookie().find((c) => c.startsWith("sid="));
        expect(cookie).toContain("HttpOnly");
        expect(cookie).toContain("SameSite=Lax");

        const replay = await new TestClient(base).post("/api/identity/login/password", body);
        expect(replay.status).toBe(400);
        expect(replay.body.error).toBe("login_expired");
    });

    test("wrong password and unknown email give the exact same 401 body", async () => {
        const { email } = await loggedInClient(base);
        const wrong = await signIn(new TestClient(base), email, "wrong-password");
        const ghost = await signIn(new TestClient(base), uniqueEmail("ghost"), "wrong-password");
        expect(wrong.status).toBe(401);
        expect(ghost.status).toBe(401);
        expect(ghost.body).toEqual(wrong.body);
        expect(wrong.body.error).toBe("invalid_credentials");
    });

    test("made-up transaction id → 400 login_expired", async () => {
        const res = await new TestClient(base).post("/api/identity/login/password", {
            transaction_id: "made-up",
            password: PASSWORD,
        });
        expect(res.status).toBe(400);
        expect(res.body.error).toBe("login_expired");
    });
});

describe("lockout after repeated wrong passwords", () => {
    test("5 wrong passwords lock the email; even the right one is refused; owner is emailed", async () => {
        const { email } = await loggedInClient(base);
        for (let i = 0; i < 5; i++) {
            expect((await signIn(new TestClient(base), email, "wrong-password")).status).toBe(401);
        }
        const locked = await signIn(new TestClient(base), email, PASSWORD);
        expect(locked.status).toBe(429);
        expect(locked.body.error).toBe("login_locked");
        expect(Number(locked.headers.get("retry-after"))).toBeGreaterThan(800);
        expect(lastEmail(email, "login_locked")?.data.minutes).toBe("15");
    });

    test("an unknown email locks exactly the same way (no enumeration through lockout)", async () => {
        const ghost = uniqueEmail("ghost");
        for (let i = 0; i < 5; i++) {
            expect((await signIn(new TestClient(base), ghost, "x")).status).toBe(401);
        }
        const locked = await signIn(new TestClient(base), ghost, "x");
        expect(locked.status).toBe(429);
        expect(locked.body.error).toBe("login_locked");
    });

    test("a correct password before the threshold resets the counter", async () => {
        const { email } = await loggedInClient(base);
        for (let i = 0; i < 4; i++) await signIn(new TestClient(base), email, "wrong-password");
        expect((await signIn(new TestClient(base), email, PASSWORD)).status).toBe(200);
        expect(await LoginThrottle.findById(emailHash(email)).lean()).toBeNull();
    });
});

describe("device recognition", () => {
    test("signing in from a new browser alerts the owner; the same browser again does not", async () => {
        const { email } = await loggedInClient(base, "devices");
        const laptop = new TestClient(base); // no device cookie yet → new device

        expect((await signIn(laptop, email)).status).toBe(200);
        const alert = lastEmail(email, "new_device_login");
        expect(alert).toBeDefined();

        await laptop.post("/api/identity/logout");
        expect((await signIn(laptop, email)).status).toBe(200);
        expect(lastEmail(email, "new_device_login")).toBe(alert); // no second alert
    });
});

describe("session: /api/identity/me and /api/identity/logout", () => {
    test("full lifecycle: 401 → sign in → 200 → logout → old cookie 401, session deleted", async () => {
        const { email } = await loggedInClient(base);
        const client = new TestClient(base);
        expect((await client.get("/api/identity/me")).status).toBe(401);

        await signIn(client, email);
        const token = client.sessionCookie!;
        const me = await client.get("/api/identity/me");
        expect(me.status).toBe(200);
        expect(me.body).toMatchObject({ email, emailVerified: false, phoneVerified: false });

        const logout = await client.post("/api/identity/logout");
        expect(logout.status).toBe(204);
        expect(await Session.countDocuments({ tokenHash: hashToken(token) })).toBe(0);
        const replay = new TestClient(base);
        replay.setCookie("sid", token);
        expect((await replay.get("/api/identity/me")).status).toBe(401);
    });

    test("fake cookie → 401 and the bad cookie is cleared; logout without session → 204", async () => {
        const client = new TestClient(base);
        client.setCookie("sid", "fake123");
        const res = await client.get("/api/identity/me");
        expect(res.status).toBe(401);
        expect(res.headers.getSetCookie().some((c) => c.startsWith("sid=;"))).toBeTrue();
        expect((await new TestClient(base).post("/api/identity/logout")).status).toBe(204);
    });
});
