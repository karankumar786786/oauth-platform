import { Router } from "express";
import {
    createClient,
    listClients,
    getClient,
    updateClient,
    deleteClient,
    rotateClientSecret,
} from "../controllers";
import { requireAuth, validate } from "../middleware";
import { createClientSchema, updateClientSchema } from "../schemas";

export const devRouter = Router();

devRouter.use(requireAuth);          // is router ke saare routes ko login chahiye

devRouter.post("/apps", validate(createClientSchema), createClient);
devRouter.get("/apps", listClients);
devRouter.get("/apps/:clientId", getClient);
devRouter.patch("/apps/:clientId", validate(updateClientSchema), updateClient);
devRouter.delete("/apps/:clientId", deleteClient);
devRouter.post("/apps/:clientId/rotate-secret", rotateClientSecret);
