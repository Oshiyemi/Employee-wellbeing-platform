import { Role, type NotificationType } from "@prisma/client";
import { prisma } from "../config/prisma";

export const createNotification = async (input: {
  userId: string;
  companyId: string;
  message: string;
  type: NotificationType;
}) =>
  prisma.notification.create({
    data: input
  });

export const notifyCompanyAdmins = async (input: {
  companyId: string;
  message: string;
  type: NotificationType;
}) => {
  const admins = await prisma.user.findMany({
    where: {
      companyId: input.companyId,
      role: Role.ADMIN,
      status: "ACTIVE"
    },
    select: {
      id: true
    }
  });

  if (!admins.length) {
    return [];
  }

  return prisma.$transaction(
    admins.map((admin) =>
      prisma.notification.create({
        data: {
          companyId: input.companyId,
          userId: admin.id,
          message: input.message,
          type: input.type
        }
      })
    )
  );
};
