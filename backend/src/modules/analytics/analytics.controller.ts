import type { Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth";
import { asyncHandler } from "../../utils/async-handler";
import { HttpError } from "../../utils/http-error";
import { buildPaginationQuerySchema } from "../../utils/pagination";
import {
  createEmployee,
  deactivateEmployee,
  getAdminEmployees,
  getAdminOverview,
  getAuditLogs,
  getEmployeeProfile,
  resetEmployeePassword,
  updateEmployee
} from "./analytics.service";
import {
  createEmployeeSchema,
  employeeListQuerySchema,
  employeeProfileQuerySchema,
  resetPasswordSchema,
  updateEmployeeSchema
} from "./analytics.schemas";

const auditLogQuerySchema = buildPaginationQuerySchema({
  defaultPageSize: 20,
  maxPageSize: 50
});

const getRouteParam = (value: string | string[] | undefined, name: string) => {
  const normalized = Array.isArray(value) ? value[0] : value;

  if (!normalized) {
    throw new HttpError(400, `Missing route parameter: ${name}`);
  }

  return normalized;
};

export const adminOverview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    throw new HttpError(401, "Authentication required");
  }

  const overview = await getAdminOverview({
    companyId: req.auth.companyId,
    adminUserId: req.auth.id
  });
  res.status(200).json(overview);
});

export const adminEmployees = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    throw new HttpError(401, "Authentication required");
  }

  const parsed = employeeListQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request");
  }

  const employees = await getAdminEmployees({
    companyId: req.auth.companyId,
    pagination: {
      page: parsed.data.page,
      pageSize: parsed.data.pageSize
    },
    search: parsed.data.search
  });
  res.status(200).json(employees);
});

export const employeeProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    throw new HttpError(401, "Authentication required");
  }

  const parsed = employeeProfileQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request");
  }

  const profile = await getEmployeeProfile({
    companyId: req.auth.companyId,
    adminUserId: req.auth.id,
    employeeId: getRouteParam(req.params.employeeId, "employeeId"),
    pagination: {
      page: parsed.data.page,
      pageSize: parsed.data.pageSize
    }
  });
  res.status(200).json(profile);
});

export const addEmployee = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    throw new HttpError(401, "Authentication required");
  }

  const parsed = createEmployeeSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request");
  }

  const employee = await createEmployee({
    companyId: req.auth.companyId,
    actorUserId: req.auth.id,
    ...parsed.data
  });

  res.status(201).json({ employee });
});

export const editEmployee = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    throw new HttpError(401, "Authentication required");
  }

  const parsed = updateEmployeeSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request");
  }

  const employee = await updateEmployee({
    companyId: req.auth.companyId,
    actorUserId: req.auth.id,
    employeeId: getRouteParam(req.params.employeeId, "employeeId"),
    ...parsed.data
  });

  res.status(200).json({ employee });
});

export const deactivateEmployeeAccount = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.auth) {
      throw new HttpError(401, "Authentication required");
    }

    await deactivateEmployee({
      companyId: req.auth.companyId,
      actorUserId: req.auth.id,
      employeeId: getRouteParam(req.params.employeeId, "employeeId")
    });

    res.status(200).json({ message: "Employee deactivated" });
  }
);

export const resetEmployeeAccountPassword = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.auth) {
      throw new HttpError(401, "Authentication required");
    }

    const parsed = resetPasswordSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request");
    }

    await resetEmployeePassword({
      companyId: req.auth.companyId,
      actorUserId: req.auth.id,
      employeeId: getRouteParam(req.params.employeeId, "employeeId"),
      password: parsed.data.password
    });

    res.status(200).json({ message: "Password reset completed" });
  }
);

export const auditLogs = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    throw new HttpError(401, "Authentication required");
  }

  const parsed = auditLogQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request");
  }

  const logs = await getAuditLogs({
    companyId: req.auth.companyId,
    pagination: parsed.data
  });

  res.status(200).json(logs);
});
