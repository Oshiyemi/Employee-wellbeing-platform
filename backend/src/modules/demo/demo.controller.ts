import type { Response } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { HttpError } from "../../utils/http-error";
import { demoAccessSchema } from "./demo.schemas";
import { createOrReuseDemoAccess } from "./demo.service";

export const demoAccess = asyncHandler(async (req, res: Response) => {
  const parsed = demoAccessSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request");
  }

  const session = await createOrReuseDemoAccess({
    ...parsed.data,
    ipAddress: req.ip ?? "unknown"
  });

  res.status(200).json(session);
});
