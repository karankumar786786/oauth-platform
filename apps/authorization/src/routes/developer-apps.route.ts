import { Router } from "express";
import {
    createClient,
    listClients,
    getClient,
    updateClient,
    deleteClient,
    rotateClientSecret,
} from "../controllers";
import { validate } from "@oauth/shared";
import { requireUser } from "../middleware";
import { createClientSchema, updateClientSchema } from "../schemas";

export const developerAppsRouter = Router();

// Phase 0: signed-in Latch user via the identity session cookie.
// Phase 5: replaced by a Bearer token with scope developer.clients from the developer console.
developerAppsRouter.use(requireUser);

developerAppsRouter.post("/apps", validate(createClientSchema), createClient);
developerAppsRouter.get("/apps", listClients);
developerAppsRouter.get("/apps/:clientId", getClient);
developerAppsRouter.patch("/apps/:clientId", validate(updateClientSchema), updateClient);
developerAppsRouter.delete("/apps/:clientId", deleteClient);
developerAppsRouter.post("/apps/:clientId/rotate-secret", rotateClientSecret);
