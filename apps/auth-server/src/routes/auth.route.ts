import { Router } from "express";
import { signup,login } from "../controllers";
import { validate } from "../middleware";
import { signupSchema,loginSchema } from "../schemas";

export const authRouter = Router();

authRouter.post("/signup", validate(signupSchema), signup);
authRouter.post("/login", validate(loginSchema), login);