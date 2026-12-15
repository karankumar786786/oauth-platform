import cookieParser from "cookie-parser";
import express from "express";
import { errorHandler, notFoundHandler } from "@oauth/shared";
import { masterRouter } from "./routes";
import { config } from "./config";

// The Express app without DB connection or listen(), so tests can import it.
export const app = express();

// Browser requests arrive through the accounts-web (Next.js) proxy; trust it for req.ip
app.set("trust proxy", config.TRUST_PROXY);

app.use(express.json({ limit: "100kb" }));
// /oauth/token (Phase 4) receives application/x-www-form-urlencoded, as RFC 6749 requires
app.use(express.urlencoded({ extended: false, limit: "100kb" }));
app.use(cookieParser());

app.use("/", masterRouter);

// must stay last: unknown routes → 404, then every thrown error → one JSON format
app.use(notFoundHandler);
app.use(errorHandler);
