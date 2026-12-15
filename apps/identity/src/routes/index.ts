import { Router } from "express";
import { requireInternalKey, requireJsonAndOrigin } from "@oauth/shared";
import { healthRouter } from "./health.route";
import { authRouter } from "./auth.route";
import { getUserForService, resolveSession } from "../controllers";
import { config } from "../config";

// Public JSON API for accounts-web (proxied as /api/identity/*). Cookie-authenticated → CSRF-checked.
const identityApi = Router();
identityApi.use(requireJsonAndOrigin(config.allowedOrigins));
identityApi.use("/", authRouter); // /api/identity/signup, /login, /me, /logout

// Service-to-service API. accounts-web never proxies /internal, and every call needs the key.
const internalApi = Router();
internalApi.use(requireInternalKey(config.INTERNAL_API_KEY));
internalApi.post("/sessions/resolve", resolveSession);
internalApi.get("/users/:userId", getUserForService);

export const masterRouter = Router();

masterRouter.use("/health", healthRouter);
masterRouter.use("/api/identity", identityApi);
masterRouter.use("/internal", internalApi);
