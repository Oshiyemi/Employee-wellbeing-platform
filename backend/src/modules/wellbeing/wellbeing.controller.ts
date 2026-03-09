import type { Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth";
import { asyncHandler } from "../../utils/async-handler";
import { HttpError } from "../../utils/http-error";
import { buildPaginationQuerySchema } from "../../utils/pagination";
import { createCheckInSchema } from "./wellbeing.schemas";
import { createCheckIn, getEmployeeDashboard, getHistory } from "./wellbeing.service";

const historyQuerySchema = buildPaginationQuerySchema({
  defaultPageSize: 10,
  maxPageSize: 25
});

export const employeeDashboard = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.auth) {
      throw new HttpError(401, "Authentication required");
    }

    const payload = await getEmployeeDashboard(req.auth.id, req.auth.companyId);
    res.status(200).json(payload);
  }
);

export const createWellbeingEntry = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.auth) {
      throw new HttpError(401, "Authentication required");
    }

    const parsed = createCheckInSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request");
    }

    const file = (req as AuthenticatedRequest & { file?: Express.Multer.File }).file;
    const entry = await createCheckIn({
      userId: req.auth.id,
      companyId: req.auth.companyId,
      actorUserId: req.auth.id,
      values: parsed.data,
      experimentalMediaPath: file?.path,
      experimentalMediaType: file?.mimetype
    });

    res.status(201).json({ entry });
  }
);

export const history = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    throw new HttpError(401, "Authentication required");
  }

  const parsed = historyQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request");
  }

  const payload = await getHistory(req.auth.id, req.auth.companyId, parsed.data);
  res.status(200).json(payload);
});
