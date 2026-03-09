import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import {
  addEmployee,
  adminEmployees,
  adminOverview,
  auditLogs,
  deactivateEmployeeAccount,
  editEmployee,
  employeeProfile,
  resetEmployeeAccountPassword
} from "./analytics.controller";

export const analyticsRouter = Router();

analyticsRouter.use(authenticate, requireRole("admin"));
analyticsRouter.get("/overview", adminOverview);
analyticsRouter.get("/employees", adminEmployees);
analyticsRouter.post("/employees", addEmployee);
analyticsRouter.get("/employees/:employeeId", employeeProfile);
analyticsRouter.patch("/employees/:employeeId", editEmployee);
analyticsRouter.post("/employees/:employeeId/deactivate", deactivateEmployeeAccount);
analyticsRouter.post("/employees/:employeeId/reset-password", resetEmployeeAccountPassword);
analyticsRouter.get("/audit-logs", auditLogs);
