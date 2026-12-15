// Test-only helpers shared by every service's test suite (import from "@oauth/shared/testing").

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

// Starts any express-like app on a random free port and returns its base URL + a stop function
export async function listenOnRandomPort(app: { listen: (port: number) => any }): Promise<{ baseUrl: string; stop: () => Promise<void> }> {
    const server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", () => resolve()));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Could not read test server port");
    return {
        baseUrl: `http://127.0.0.1:${address.port}`,
        stop: async () => {
            // fetch keeps connections alive; close them or server.close() waits forever
            server.closeAllConnections?.();
            await new Promise<void>((resolve) => server.close(() => resolve()));
        },
    };
}
