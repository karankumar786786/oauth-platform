import { beforeAll, describe, expect, test } from "bun:test";
import { TestClient, lastEmail, lastSms, loggedInClient, startTestServer } from "./helpers";

let base: string;
beforeAll(async () => {
    base = await startTestServer();
});

describe("email verification", () => {
    test("the code from the signup email verifies the address", async () => {
        const { client, email } = await loggedInClient(base);
        const code = lastEmail(email, "email_verification_code")!.data.code!;

        const res = await client.post("/api/identity/email/verify", { code });
        expect(res.status).toBe(200);
        expect((await client.get("/api/identity/me")).body.emailVerified).toBeTrue();

        // used up: the same code can't be used again
        const again = await client.post("/api/identity/email/verify", { code });
        expect(again.status).toBe(400);
        expect(again.body.error).toBe("invalid_code");
    });

    test("wrong codes count down, and the 5th wrong one destroys the code", async () => {
        const { client, email } = await loggedInClient(base);
        const real = lastEmail(email, "email_verification_code")!.data.code!;
        const wrong = real === "000000" ? "111111" : "000000";

        const first = await client.post("/api/identity/email/verify", { code: wrong });
        expect(first.status).toBe(400);
        expect(first.body.error_description).toContain("4 tries left");

        for (let i = 0; i < 4; i++) await client.post("/api/identity/email/verify", { code: wrong });
        // even the real code is dead now
        const afterLimit = await client.post("/api/identity/email/verify", { code: real });
        expect(afterLimit.status).toBe(400);
        expect(afterLimit.body.error_description).toContain("expired");
    });

    test("resend replaces the previous code", async () => {
        const { client, email } = await loggedInClient(base);
        const oldCode = lastEmail(email, "email_verification_code")!.data.code!;
        expect((await client.post("/api/identity/email/verification")).status).toBe(202);
        const newCode = lastEmail(email, "email_verification_code")!.data.code!;

        if (oldCode !== newCode) {
            expect((await client.post("/api/identity/email/verify", { code: oldCode })).status).toBe(400);
        }
        expect((await client.post("/api/identity/email/verify", { code: newCode })).status).toBe(200);
        // already verified → resend refused
        expect((await client.post("/api/identity/email/verification")).status).toBe(400);
    });

    test("code format is checked; signed-out users are refused", async () => {
        const { client } = await loggedInClient(base);
        expect((await client.post("/api/identity/email/verify", { code: "12ab" })).status).toBe(400);
        expect((await new TestClient(base).post("/api/identity/email/verify", { code: "123456" })).status).toBe(401);
    });
});

describe("phone verification", () => {
    test("texts a code; the number is saved only after the code is entered", async () => {
        const { client } = await loggedInClient(base);
        const phone = "+91 98765 43210";

        const start = await client.post("/api/identity/phone", { phone });
        expect(start.status).toBe(202);
        expect(start.body.sent_to).toBe("+919876543210");
        expect((await client.get("/api/identity/me")).body.phone).toBeUndefined();

        const code = lastSms("+919876543210")!.data.code!;
        const verify = await client.post("/api/identity/phone/verify", { code: code.slice(0, 3) + " " + code.slice(3) });
        expect(verify.status).toBe(200);
        expect(verify.body).toEqual({ phone: "+919876543210", phoneVerified: true });
    });

    test("rejects numbers not in international format", async () => {
        const { client } = await loggedInClient(base);
        const res = await client.post("/api/identity/phone", { phone: "9876543210" });
        expect(res.status).toBe(400);
        expect(res.body.details.phone[0]).toContain("international format");
    });
});
