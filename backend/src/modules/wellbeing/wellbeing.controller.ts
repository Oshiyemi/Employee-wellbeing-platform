import type { Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth";
import { analyzeMediaWithDeepface } from "../../services/deepface.service";
import { asyncHandler } from "../../utils/async-handler";
import { HttpError } from "../../utils/http-error";
import { buildPaginationQuerySchema } from "../../utils/pagination";
import { createCheckInSchema } from "./wellbeing.schemas";
import { createCheckIn, getHistory, getOverview, getRecommendations } from "./wellbeing.service";

const historyQuerySchema = buildPaginationQuerySchema({
  defaultPageSize: 8,
  maxPageSize: 20
});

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
    const deepface = await analyzeMediaWithDeepface(file?.path, file?.mimetype);
    const entry = await createCheckIn(req.auth.id, parsed.data, deepface, file?.mimetype);

    res.status(201).json({ entry });
  }
);

export const overview = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    throw new HttpError(401, "Authentication required");
  }

  const payload = await getOverview(req.auth.id);
  res.status(200).json(payload);
});

export const history = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    throw new HttpError(401, "Authentication required");
  }

  const parsed = historyQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request");
  }

  const payload = await getHistory(req.auth.id, parsed.data);
  res.status(200).json(payload);
});

export const recommendations = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.auth) {
      throw new HttpError(401, "Authentication required");
    }

    const items = await getRecommendations(req.auth.id);
    res.status(200).json({ recommendations: items });
  }
);
