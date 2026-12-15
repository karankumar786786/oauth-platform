import { ERROR_CODES, type ErrorCode } from "@oauth/constants";

type AppErrorOptions = {
    status: number;
    code: ErrorCode;
    message: string;
    details?: unknown;
};

// An error that is safe to show to the client. Anything else that is thrown
// becomes a generic 500 in the error handler.
export class AppError extends Error {
    readonly status: number;
    readonly code: ErrorCode;
    readonly details?: unknown;

    constructor({ status, code, message, details }: AppErrorOptions) {
        super(message);
        this.name = "AppError";
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

type FactoryOptions = { code?: ErrorCode; details?: unknown };

export const badRequest = (message = "Invalid request", opts: FactoryOptions = {}) =>
    new AppError({ status: 400, code: opts.code ?? ERROR_CODES.INVALID_REQUEST, message, details: opts.details });

export const unauthorized = (message = "Authentication required", opts: FactoryOptions = {}) =>
    new AppError({ status: 401, code: opts.code ?? ERROR_CODES.UNAUTHENTICATED, message, details: opts.details });

export const forbidden = (message = "Not allowed", opts: FactoryOptions = {}) =>
    new AppError({ status: 403, code: opts.code ?? ERROR_CODES.FORBIDDEN, message, details: opts.details });

export const notFound = (message = "Not found", opts: FactoryOptions = {}) =>
    new AppError({ status: 404, code: opts.code ?? ERROR_CODES.NOT_FOUND, message, details: opts.details });

export const tooManyRequests = (message = "Too many requests, try again later", opts: FactoryOptions = {}) =>
    new AppError({ status: 429, code: opts.code ?? ERROR_CODES.TOO_MANY_REQUESTS, message, details: opts.details });

export const conflict = (message: string, opts: FactoryOptions & { code: ErrorCode }) =>
    new AppError({ status: 409, code: opts.code, message, details: opts.details });
