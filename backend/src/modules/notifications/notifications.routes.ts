import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { notifications, readNotification } from "./notifications.controller";

export const notificationsRouter = Router();

notificationsRouter.use(authenticate);
notificationsRouter.get("/", notifications);
notificationsRouter.post("/:notificationId/read", readNotification);
