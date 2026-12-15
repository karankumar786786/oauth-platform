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

// Every field optional, but at least one required. Written out (not createClientSchema.partial())
// so `scopes` has NO default: a missing field must mean "leave unchanged", never "reset to openid".
// strictObject rejects unknown keys, so `type` (not editable) gets a clear 400 instead of being silently dropped.
export const updateClientSchema = z
    .strictObject({
        name: z.string().trim().min(1).max(100).optional(),
        redirect_uris: z.array(redirectUriSchema).min(1).max(MAX_REDIRECT_URIS).optional(),
        scopes: z.array(z.enum(SCOPES)).min(1).optional(),
    })
    .refine((body) => Object.keys(body).length > 0, {
        message: "Provide at least one of: name, redirect_uris, scopes",
    });

export type UpdateClientInput = z.infer<typeof updateClientSchema>;