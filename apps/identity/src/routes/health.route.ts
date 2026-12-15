import {health} from "../controllers";
import {Router} from "express";


export const healthRouter = Router();

healthRouter.get("/",health);