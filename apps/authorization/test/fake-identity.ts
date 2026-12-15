import express from "express";
import { randomToken, requireInternalKey } from "@oauth/shared";
import { listenOnRandomPort } from "@oauth/shared/testing";

// A stand-in for the identity service that speaks the same /internal API.
// Authorization tests run against this instead of a real identity + its database,
// so they test authorization alone; identity's own tests cover the real endpoints.
export class FakeIdentity {
    private readonly sessions = new Map<string, { userId: string; authTime: number }>();
    private readonly users = new Map<string, { id: string; email: string; name?: string }>();
    private counter = 0;

    constructor(private readonly apiKey: string) {}

    // "Sign in" a new user: returns the session token a browser cookie would hold
    signIn(prefix = "user"): { sessionToken: string; userId: string; email: string } {
        this.counter += 1;
        const userId = (Date.now().toString(16) + this.counter.toString(16)).padStart(24, "0").slice(-24);
        const email = `${prefix}.${this.counter}@example.com`;
        const sessionToken = randomToken(32);
        this.users.set(userId, { id: userId, email });
        this.sessions.set(sessionToken, { userId, authTime: Math.floor(Date.now() / 1000) });
        return { sessionToken, userId, email };
    }

    signOut(sessionToken: string) {
        this.sessions.delete(sessionToken);
    }

    async start() {
        const app = express();
        app.use(express.json());
        app.use("/internal", requireInternalKey(this.apiKey));
        app.post("/internal/sessions/resolve", (req, res) => {
            const session = this.sessions.get(String(req.body?.session_token ?? ""));
            if (!session) return res.json({ active: false });
            res.json({ active: true, user_id: session.userId, auth_time: session.authTime, expires_at: session.authTime + 86400 });
        });
        app.get("/internal/users/:id", (req, res) => {
            const user = this.users.get(req.params.id);
            if (!user) return res.status(404).json({ error: "not_found" });
            res.json({ ...user, email_verified: false });
        });
        return listenOnRandomPort(app);
    }
}
