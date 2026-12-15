import {Router} from "express";
import {healthRouter} from "./health.route";


export const masterRouter = Router();


masterRouter.use("/health",healthRouter);