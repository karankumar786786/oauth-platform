import { Router } from "express";
import { createClient, listClients, getClient } from "../controllers";
import { requireAuth, validate } from "../middleware";
import { createClientSchema } from "../schemas";

export const devRouter = Router();

devRouter.use(requireAuth);          // is router ke saare routes ko login chahiye

devRouter.post("/apps", validate(createClientSchema), createClient);
devRouter.get("/apps", listClients);
devRouter.get("/apps/:clientId", getClient);