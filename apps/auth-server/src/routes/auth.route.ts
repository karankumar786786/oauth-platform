import { Router } from "express";
import { signup } from "../controllers";
import { validate } from "../middleware";
import { signupSchema } from "../schemas";

export const authRouter = Router();

authRouter.post("/signup", validate(signupSchema), signup);