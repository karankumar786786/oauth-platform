import { NextFunction, Request, Response } from "express";
import {z} from "zod";
import { badRequest } from "@oauth/shared";


export function validate(schema:z.ZodType) {
    return function (req:Request,_res:Response,next:NextFunction) {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            // thrown errors in middleware go straight to the error handler
            throw badRequest("Invalid request body", {
                details: z.flattenError(result.error).fieldErrors
            });
        }

        req.body = result.data;
        next();
    }
}
