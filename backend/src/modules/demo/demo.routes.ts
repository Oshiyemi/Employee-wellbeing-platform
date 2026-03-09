import { Router } from "express";
import { demoAccess } from "./demo.controller";

export const demoRouter = Router();

demoRouter.post("/access", demoAccess);
