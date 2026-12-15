import type { ErrorRequestHandler, RequestHandler } from "express";
import { ERROR_CODES } from "@oauth/constants";
import { AppError, notFound } from "../errors/app-error";
import type { ErrorBody } from "./error-response";

// Mount after all routers: turns unknown routes into a 404 AppError
export const notFoundHandler: RequestHandler = (_req, _res, next) => {
    next(notFound("Route not found"));
};

// Mount last. Express recognises it as an error handler by its 4 arguments.
export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof AppError) {
        const body: ErrorBody = { error: err.code, error_description: err.message };
        if (err.details !== undefined) body.details = err.details;
        return res.status(err.status).json(body);
    }

    // Malformed JSON from express.json() (body-parser sets type and status)
    if (isBodyParseError(err)) {
        const body: ErrorBody = { error: ERROR_CODES.INVALID_REQUEST, error_description: "Malformed JSON body" };
        return res.status(400).json(body);
    }

    // Unknown error: log everything on the server, tell the client nothing internal
    console.error("[unhandled error]", err);
    const body: ErrorBody = { error: ERROR_CODES.SERVER_ERROR, error_description: "Something went wrong" };
    return res.status(500).json(body);
};

function isBodyParseError(err: unknown): boolean {
    return typeof err === "object" && err !== null && "type" in err && err.type === "entity.parse.failed";
}
