import { Router } from "express";
import { requireJsonAndOrigin } from "@oauth/shared";
import { healthRouter } from "./health.route";
import { developerAppsRouter } from "./developer-apps.route";
import { loadUser } from "../middleware";
import { config } from "../config";

// Client registry for app developers. Cookie-authenticated for now → CSRF-checked.
const developerApi = Router();
developerApi.use(requireJsonAndOrigin(config.allowedOrigins));
developerApi.use(loadUser);
developerApi.use("/", developerAppsRouter); // /developer/apps, /developer/apps/:clientId ...

export const masterRouter = Router();

masterRouter.use("/health", healthRouter);
masterRouter.use("/developer", developerApi);
// Phase 4: /oauth/authorize, /oauth/token, /oauth/revoke, /.well-known/jwks.json
