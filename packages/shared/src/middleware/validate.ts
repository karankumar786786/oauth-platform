import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { badRequest } from "../errors/app-error";

// Validates req.body against a Zod schema and replaces it with the parsed (trimmed,
// lowercased, unknown-keys-stripped) result. Controllers only ever see valid data.
export function validate(schema: z.ZodType) {
    return function (req: Request, _res: Response, next: NextFunction) {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            const { fieldErrors, formErrors } = z.flattenError(result.error);
            // formErrors = problems with the body as a whole (missing body, unknown key,
            // object-level refine); show the first one instead of a generic message
            throw badRequest(formErrors[0] ?? "Invalid request body", {
                details: fieldErrors,
            });
        }

        req.body = result.data;
        next();
    };
}
