import type { Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth";
import { asyncHandler } from "../../utils/async-handler";
import { HttpError } from "../../utils/http-error";
import { getNotifications, markNotificationRead } from "./notifications.service";

const getRouteParam = (value: string | string[] | undefined, name: string) => {
  const normalized = Array.isArray(value) ? value[0] : value;

  if (!normalized) {
    throw new HttpError(400, `Missing route parameter: ${name}`);
  }

  return normalized;
};

export const notifications = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    throw new HttpError(401, "Authentication required");
  }

  const items = await getNotifications({
    userId: req.auth.id,
    companyId: req.auth.companyId
  });

  res.status(200).json({ notifications: items });
});

export const readNotification = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.auth) {
    throw new HttpError(401, "Authentication required");
  }

  await markNotificationRead({
    userId: req.auth.id,
    companyId: req.auth.companyId,
    notificationId: getRouteParam(req.params.notificationId, "notificationId")
  });

  res.status(200).json({ message: "Notification marked as read" });
});
