import type { Response } from "express";
import { HttpError } from "../../utils/http-error";
import { buildPaginationQuerySchema } from "../../utils/pagination";
import { asyncHandler } from "../../utils/async-handler";
import { getAdminEmployees, getAdminOverview } from "./analytics.service";

const employeeQuerySchema = buildPaginationQuerySchema({
  defaultPageSize: 10,
  maxPageSize: 25
});

export const adminOverview = asyncHandler(async (_req, res: Response) => {
  const overview = await getAdminOverview();
  res.status(200).json(overview);
});

export const adminEmployees = asyncHandler(async (req, res: Response) => {
  const parsed = employeeQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request");
  }

  const employees = await getAdminEmployees(parsed.data);
  res.status(200).json(employees);
});
