import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import { adminEmployees, adminOverview } from "./analytics.controller";

export const analyticsRouter = Router();

analyticsRouter.use(authenticate, requireRole("admin"));
analyticsRouter.get("/overview", adminOverview);
analyticsRouter.get("/employees", adminEmployees);
