import cookieParser from "cookie-parser";
import express from "express";
import { errorHandler, notFoundHandler } from "@oauth/shared";
import { masterRouter } from "./routes";
import { loadSession } from "./middleware";
import { config } from "./config";

// The Express app without DB connection or listen(), so tests can import it.
export const app = express();

// Requests normally arrive through the Next.js auth-ui proxy. Trusting that proxy makes
// req.ip the real client IP (from X-Forwarded-For) instead of the proxy's, which the
// rate limiter depends on — otherwise every user would share one bucket.
app.set("trust proxy", config.TRUST_PROXY);

app.use(express.json({ limit: "100kb" }));
// /oauth/token (Phase 4) receives application/x-www-form-urlencoded, as RFC 6749 requires
app.use(express.urlencoded({ extended: false, limit: "100kb" }));
app.use(cookieParser());
app.use(loadSession);

app.use("/", masterRouter);

// must stay last: unknown routes → 404, then every thrown error → one JSON format
app.use(notFoundHandler);
app.use(errorHandler);
