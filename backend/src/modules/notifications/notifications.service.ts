import { prisma } from "../../config/prisma";
import { HttpError } from "../../utils/http-error";

export const getNotifications = async (input: { userId: string; companyId: string }) => {
  const notifications = await prisma.notification.findMany({
    where: {
      userId: input.userId,
      companyId: input.companyId
    },
    orderBy: {
      createdAt: "desc"
    },
    take: 20
  });

  return notifications.map((notification) => ({
    id: notification.id,
    message: notification.message,
    type: notification.type.toLowerCase(),
    readStatus: notification.readStatus,
    createdAt: notification.createdAt
  }));
};

export const markNotificationRead = async (input: {
  userId: string;
  companyId: string;
  notificationId: string;
}) => {
  const notification = await prisma.notification.findFirst({
    where: {
      id: input.notificationId,
      userId: input.userId,
      companyId: input.companyId
    }
  });

  if (!notification) {
    throw new HttpError(404, "Notification not found");
  }

  await prisma.notification.update({
    where: {
      id: input.notificationId
    },
    data: {
      readStatus: true
    }
  });
};
