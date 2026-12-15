import { beforeAll, describe, expect, test } from "bun:test";
import { Session } from "../src/models";
import { TestClient, lastEmail, loggedInClient, signIn, startTestServer, uniqueEmail, PASSWORD } from "./helpers";

let base: string;
beforeAll(async () => {
    base = await startTestServer();
});

const NEW_PASSWORD = "brand-new-password";

describe("password recovery", () => {
    test("code from email + new password: other sessions end, old password stops working, new one works", async () => {
        const { client: oldBrowser, email } = await loggedInClient(base);
        const userId = (await oldBrowser.get("/api/identity/me")).body.id;

        const browser = new TestClient(base);
        const start = await browser.post("/api/identity/recovery/start", { email });
        expect(start.status).toBe(202);
        const code = lastEmail(email, "password_reset_code")!.data.code!;

        const done = await browser.post("/api/identity/recovery/complete", {
            recovery_id: start.body.recovery_id,
            code,
            new_password: NEW_PASSWORD,
        });
        expect(done.status).toBe(200);
        expect((await browser.get("/api/identity/me")).status).toBe(200); // signed in here

        expect((await oldBrowser.get("/api/identity/me")).status).toBe(401); // kicked out there
        expect(await Session.countDocuments({ userId })).toBe(1);
        expect((await signIn(new TestClient(base), email, PASSWORD)).status).toBe(401);
        expect((await signIn(new TestClient(base), email, NEW_PASSWORD)).status).toBe(200);
    });

    test("unknown email: same 202 shape, no email sent, completion fails like a wrong code", async () => {
        const { email: realEmail } = await loggedInClient(base);
        const ghost = uniqueEmail("ghost");

        const real = await new TestClient(base).post("/api/identity/recovery/start", { email: realEmail });
        const fake = await new TestClient(base).post("/api/identity/recovery/start", { email: ghost });
        expect(fake.status).toBe(real.status);
        expect(Object.keys(fake.body).sort()).toEqual(Object.keys(real.body).sort());
        expect(lastEmail(ghost, "password_reset_code")).toBeUndefined();

        const res = await new TestClient(base).post("/api/identity/recovery/complete", {
            recovery_id: fake.body.recovery_id,
            code: "123456",
            new_password: NEW_PASSWORD,
        });
        expect(res.status).toBe(400);
        expect(res.body.error).toBe("invalid_code");
    });

    test("wrong code → 400 and the password is unchanged", async () => {
        const { email } = await loggedInClient(base);
        const start = await new TestClient(base).post("/api/identity/recovery/start", { email });
        const real = lastEmail(email, "password_reset_code")!.data.code!;

        const res = await new TestClient(base).post("/api/identity/recovery/complete", {
            recovery_id: start.body.recovery_id,
            code: real === "000000" ? "111111" : "000000",
            new_password: NEW_PASSWORD,
        });
        expect(res.status).toBe(400);
        expect((await signIn(new TestClient(base), email, PASSWORD)).status).toBe(200);
    });

    test("recovering lifts a sign-in lock", async () => {
        const { email } = await loggedInClient(base);
        for (let i = 0; i < 5; i++) await signIn(new TestClient(base), email, "wrong-password");
        expect((await signIn(new TestClient(base), email, PASSWORD)).status).toBe(429);

        const browser = new TestClient(base);
        const start = await browser.post("/api/identity/recovery/start", { email });
        await browser.post("/api/identity/recovery/complete", {
            recovery_id: start.body.recovery_id,
            code: lastEmail(email, "password_reset_code")!.data.code!,
            new_password: NEW_PASSWORD,
        });
        expect((await signIn(new TestClient(base), email, NEW_PASSWORD)).status).toBe(200);
    });

    test("new password must meet the rules", async () => {
        const res = await new TestClient(base).post("/api/identity/recovery/complete", {
            recovery_id: "x",
            code: "123456",
            new_password: "short",
        });
        expect(res.status).toBe(400);
        expect(res.body.details.new_password).toBeDefined();
    });
});
