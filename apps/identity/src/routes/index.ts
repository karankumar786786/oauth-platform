import { Router } from "express";
import { healthRouter } from "./health.route";
import { authRouter } from "./auth.route";
import { devRouter } from "./dev.route";
import { requireJsonAndOrigin } from "../middleware";

// JSON API used by our own React auth-ui. Cookie-authenticated, so CSRF-checked.
const apiRouter = Router();
apiRouter.use(requireJsonAndOrigin);
apiRouter.use("/auth", authRouter);   // /api/auth/signup, /login, /me, /logout
apiRouter.use("/dev", devRouter);     // /api/dev/apps...

export const masterRouter = Router();

masterRouter.use("/health", healthRouter);
masterRouter.use("/api", apiRouter);
// Phase 3+: OAuth/OIDC standard endpoints stay at the root (/oauth/*, /.well-known/*, /userinfo)
