import type { Request, Response } from "express";
import { Client } from "@oauth/db";
import { CLIENT_TYPES } from "@oauth/constants";
import { notFound, unauthorized } from "@oauth/shared";
import { randomToken, sha256 } from "../lib";
import type { CreateClientInput } from "../schemas";

type ClientRecord = {
    clientId: string;
    name: string;
    type: string;
    redirectUris: string[];
    allowedScopes: string[];
    createdAt?: Date;
};

// DB fields (camelCase) → API fields (snake_case, RFC 7591 naming). Never includes the secret.
function toClientResponse(client: ClientRecord) {
    return {
        client_id: client.clientId,
        client_type: client.type,
        name: client.name,
        redirect_uris: client.redirectUris,
        scopes: client.allowedScopes,
        created_at: client.createdAt,
    };
}

function currentUserId(req: Request): string {
    if (!req.user) {
        throw unauthorized();
    }
    return req.user.id;
}

export async function createClient(req: Request, res: Response) {
    const ownerId = currentUserId(req);
    const { name, type, redirect_uris, scopes } = req.body as CreateClientInput;

    const clientId = randomToken(16);
    const clientSecret = type === CLIENT_TYPES.CONFIDENTIAL ? randomToken(32) : undefined;

    const client = await Client.create({
        clientId,
        clientSecretHash: clientSecret ? sha256(clientSecret) : undefined,
        ownerId,
        name,
        type,
        redirectUris: [...new Set(redirect_uris)],     // duplicates hata do
        allowedScopes: [...new Set(scopes)],
    });

    return res.status(201).json({
        ...toClientResponse(client),
        // the only time the plain secret is ever returned
        ...(clientSecret ? { client_secret: clientSecret } : {}),
    });
}

export async function listClients(req: Request, res: Response) {
    const ownerId = currentUserId(req);

    const clients = await Client.find({ ownerId }).sort({ createdAt: -1 }).lean();

    return res.json(clients.map(toClientResponse));
}

export async function getClient(req: Request, res: Response) {
    const ownerId = currentUserId(req);

    // owner check is part of the query: someone else's app looks exactly like a missing one
    const client = await Client.findOne({ clientId: req.params.clientId, ownerId }).lean();

    if (!client) {
        throw notFound("App not found");
    }

    return res.json(toClientResponse(client));
}