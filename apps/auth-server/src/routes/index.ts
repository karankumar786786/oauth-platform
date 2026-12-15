import {Router} from "express";
import {healthRouter} from "./health.route";
import { authRouter } from "./auth.route";
import { devRouter } from "./dev.route";


export const masterRouter = Router();


masterRouter.use("/health",healthRouter);
masterRouter.use("/", authRouter);
masterRouter.use("/dev",devRouter);