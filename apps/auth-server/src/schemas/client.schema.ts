import { z } from "zod";
import { CLIENT_TYPES, MAX_REDIRECT_URIS, SCOPES } from "@oauth/constants";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const redirectUriSchema = z.string().trim().superRefine((value, ctx) => {
    let url: URL;
    try {
        url = new URL(value);
    } catch {
        ctx.addIssue({ code: "custom", message: "Must be an absolute URL" });
        return;
    }

    const isLocal = LOCAL_HOSTS.has(url.hostname);
    const httpsOrLocalHttp = url.protocol === "https:" || (url.protocol === "http:" && isLocal);

    if (!httpsOrLocalHttp) {
        ctx.addIssue({ code: "custom", message: "Must use https (http only for localhost)" });
    }
    if (value.includes("#")) {
        ctx.addIssue({ code: "custom", message: "Must not contain a fragment (#)" });
    }
    if (value.includes("*")) {
        ctx.addIssue({ code: "custom", message: "Wildcards are not allowed" });
    }
});

export const createClientSchema = z.object({
    name: z.string().trim().min(1).max(100),
    type: z.enum(CLIENT_TYPES),
    redirect_uris: z.array(redirectUriSchema).min(1).max(MAX_REDIRECT_URIS),
    scopes: z.array(z.enum(SCOPES)).min(1).default([SCOPES.OPENID]),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;