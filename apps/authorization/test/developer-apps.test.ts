import { beforeAll, describe, expect, test } from "bun:test";
import { Client } from "../src/models";
import { TestClient, signOut, signedInClient, startTestServer } from "./helpers";

let base: string;
let owner: TestClient;
let stranger: TestClient;

beforeAll(async () => {
    base = await startTestServer();
    owner = signedInClient(base, "owner").client;
    stranger = signedInClient(base, "stranger").client;
});

const confidentialApp = {
    name: "My Test App",
    type: "confidential",
    redirect_uris: ["http://localhost:3000/callback"],
    scopes: ["openid", "email"],
};

async function createApp(body: object = confidentialApp) {
    const res = await owner.post("/developer/apps", body);
    expect(res.status).toBe(201);
    return res.body as { client_id: string; client_secret?: string };
}

async function storedSecretHash(clientId: string) {
    const doc = await Client.findOne({ clientId }).select("+clientSecretHash").lean();
    return doc?.clientSecretHash;
}

describe("create", () => {
    test("confidential app → 201 with client_id and a one-time client_secret; only its hash is stored", async () => {
        const app = await createApp();
        expect(app.client_id).toBeString();
        expect(app.client_secret).toBeString();
        const hash = await storedSecretHash(app.client_id);
        expect(hash).toMatch(/^[0-9a-f]{64}$/);
        expect(hash).not.toBe(app.client_secret);
    });

    test("public app → no client_secret, default scope openid", async () => {
        const res = await owner.post("/developer/apps", {
            name: "My SPA",
            type: "public",
            redirect_uris: ["https://spa.example.com/cb"],
        });
        expect(res.status).toBe(201);
        expect(res.body.client_secret).toBeUndefined();
        expect(res.body.scopes).toEqual(["openid"]);
    });

    test.each([
        ["http://evil.com/cb", "https"],
        ["https://app.com/cb#x", "fragment"],
        ["https://app.com/cb#", "fragment"],
        ["https://*.app.com/cb", "Wildcards"],
        ["not-a-url", "absolute URL"],
        ["javascript:alert(1)", "https"],
    ])("rejects redirect URI %p", async (uri, messagePart) => {
        const res = await owner.post("/developer/apps", { ...confidentialApp, redirect_uris: [uri] });
        expect(res.status).toBe(400);
        expect(res.body.details.redirect_uris.join(" ")).toContain(messagePart);
    });

    test("unknown scope → 400", async () => {
        const res = await owner.post("/developer/apps", { ...confidentialApp, scopes: ["admin"] });
        expect(res.status).toBe(400);
    });

    test("not logged in → 401", async () => {
        expect((await new TestClient(base).get("/developer/apps")).status).toBe(401);
    });
});

describe("read", () => {
    test("list shows only my apps and never a secret", async () => {
        const app = await createApp();
        const mine = await owner.get("/developer/apps");
        expect(mine.status).toBe(200);
        expect(mine.body.some((a: any) => a.client_id === app.client_id)).toBeTrue();
        expect(JSON.stringify(mine.body)).not.toContain("secret");

        const theirs = await stranger.get("/developer/apps");
        expect(theirs.body.some((a: any) => a.client_id === app.client_id)).toBeFalse();
    });

    test("someone else's app → 404, not 403", async () => {
        const app = await createApp();
        expect((await owner.get(`/developer/apps/${app.client_id}`)).status).toBe(200);
        expect((await stranger.get(`/developer/apps/${app.client_id}`)).status).toBe(404);
    });
});

describe("update", () => {
    test("rename keeps scopes and type (no silent reset to openid)", async () => {
        const app = await createApp();
        const res = await owner.patch(`/developer/apps/${app.client_id}`, { name: "Renamed App" });
        expect(res.status).toBe(200);
        expect(res.body.name).toBe("Renamed App");
        expect(res.body.scopes).toEqual(["openid", "email"]);
        expect(res.body.client_type).toBe("confidential");
    });

    test("redirect_uris are de-duplicated and validated", async () => {
        const app = await createApp();
        const ok = await owner.patch(`/developer/apps/${app.client_id}`, {
            redirect_uris: ["https://app.example.com/cb", "https://app.example.com/cb"],
        });
        expect(ok.body.redirect_uris).toEqual(["https://app.example.com/cb"]);

        const bad = await owner.patch(`/developer/apps/${app.client_id}`, { redirect_uris: ["http://evil.com/cb"] });
        expect(bad.status).toBe(400);
    });

    test("empty body and non-editable `type` → 400 with a clear message", async () => {
        const app = await createApp();
        const empty = await owner.patch(`/developer/apps/${app.client_id}`, {});
        expect(empty.status).toBe(400);
        expect(empty.body.error_description).toContain("at least one");

        const typeChange = await owner.patch(`/developer/apps/${app.client_id}`, { type: "public" });
        expect(typeChange.status).toBe(400);
        expect(typeChange.body.error_description).toContain("type");
    });
});

describe("rotate secret", () => {
    test("confidential → new secret, stored hash changes", async () => {
        const app = await createApp();
        const before = await storedSecretHash(app.client_id);
        const res = await owner.post(`/developer/apps/${app.client_id}/rotate-secret`);
        expect(res.status).toBe(200);
        expect(res.body.client_secret).toBeString();
        expect(res.body.client_secret).not.toBe(app.client_secret);
        expect(await storedSecretHash(app.client_id)).not.toBe(before);
    });

    test("public → 400", async () => {
        const res = await owner.post("/developer/apps", {
            name: "SPA",
            type: "public",
            redirect_uris: ["https://spa.example.com/cb"],
        });
        const rotate = await owner.post(`/developer/apps/${res.body.client_id}/rotate-secret`);
        expect(rotate.status).toBe(400);
    });
});

describe("delete", () => {
    test("204, then 404 on repeat and on read", async () => {
        const app = await createApp();
        expect((await owner.delete(`/developer/apps/${app.client_id}`)).status).toBe(204);
        expect((await owner.delete(`/developer/apps/${app.client_id}`)).status).toBe(404);
        expect((await owner.get(`/developer/apps/${app.client_id}`)).status).toBe(404);
    });
});

describe("ownership on writes", () => {
    test("stranger cannot patch, rotate or delete; owner's app is unchanged", async () => {
        const app = await createApp();
        const hashBefore = await storedSecretHash(app.client_id);

        expect((await stranger.patch(`/developer/apps/${app.client_id}`, { name: "hacked" })).status).toBe(404);
        expect((await stranger.post(`/developer/apps/${app.client_id}/rotate-secret`)).status).toBe(404);
        expect((await stranger.delete(`/developer/apps/${app.client_id}`)).status).toBe(404);

        const still = await owner.get(`/developer/apps/${app.client_id}`);
        expect(still.status).toBe(200);
        expect(still.body.name).toBe(confidentialApp.name);
        expect(await storedSecretHash(app.client_id)).toBe(hashBefore);
    });
});

describe("session comes from identity", () => {
    test("no cookie, unknown cookie, or signed-out session → 401", async () => {
        expect((await new TestClient(base).get("/developer/apps")).status).toBe(401);

        const fake = new TestClient(base);
        fake.setCookie("sid", "not-a-real-session");
        expect((await fake.get("/developer/apps")).status).toBe(401);

        const { client, sessionToken } = signedInClient(base);
        expect((await client.get("/developer/apps")).status).toBe(200);
        signOut(sessionToken);
        expect((await client.get("/developer/apps")).status).toBe(401);
    });

    test("POST from a foreign Origin → 403 (CSRF)", async () => {
        const res = await owner.request("POST", "/developer/apps", {
            headers: { origin: "https://evil.example" },
            json: confidentialApp,
        });
        expect(res.status).toBe(403);
    });
});
