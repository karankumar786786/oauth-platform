import {Router} from "express";
import {healthRouter} from "./health.route";
import { authRouter } from "./auth.route";


export const masterRouter = Router();


masterRouter.use("/health",healthRouter);
masterRouter.use("/", authRouter);