import { DemoAccessStatus, Role, UserStatus } from "@prisma/client";
import crypto from "node:crypto";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { rebuildAnalyticsSnapshot } from "../../services/analytics-snapshot.service";
import { createAuditLog } from "../../services/audit-log.service";
import { HttpError } from "../../utils/http-error";
import { hashPassword } from "../../utils/password";
import { getUserSession } from "../auth/auth.service";
import type { DemoAccessInput } from "./demo.schemas";

const makeDemoPassword = () => crypto.randomBytes(12).toString("base64url");

const getExpiryDate = () => new Date(Date.now() + env.DEMO_ACCESS_DAYS * 24 * 60 * 60 * 1000);

const createDemoHistory = async (companyId: string, userId: string) => {
  const now = Date.now();
  const entries = [
    {
      createdAt: new Date(now - 5 * 24 * 60 * 60 * 1000),
      moodLevel: 4,
      stressLevel: 2,
      workloadLevel: 3,
      sleepHours: 7.5,
      workLifeBalanceRating: 4,
      jobSatisfaction: 4,
      supportNeeded: false,
      wellbeingScore: 82,
      burnoutRisk: "LOW" as const,
      recommendation: "Keep the current cadence and continue checking in twice a week."
    },
    {
      createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
      moodLevel: 3,
      stressLevel: 4,
      workloadLevel: 4,
      sleepHours: 6,
      workLifeBalanceRating: 2,
      jobSatisfaction: 3,
      supportNeeded: true,
      wellbeingScore: 54,
      burnoutRisk: "HIGH" as const,
      recommendation: "Prioritise workload rebalancing and book a short support conversation this week."
    }
  ];

  await prisma.wellbeingEntry.createMany({
    data: entries.map((entry) => ({
      companyId,
      userId,
      notes: "Demo check-in data for Thrive HQ.",
      ...entry
    }))
  });
};

export const expireDemoAccesses = async () => {
  const expired = await prisma.demoAccess.findMany({
    where: {
      status: DemoAccessStatus.ACTIVE,
      expiresAt: {
        lte: new Date()
      }
    },
    select: {
      id: true,
      guestAdminUserId: true,
      guestEmployeeId: true
    }
  });

  if (!expired.length) {
    return;
  }

  await prisma.$transaction([
    prisma.demoAccess.updateMany({
      where: {
        id: {
          in: expired.map((item) => item.id)
        }
      },
      data: {
        status: DemoAccessStatus.EXPIRED
      }
    }),
    prisma.user.updateMany({
      where: {
        id: {
          in: expired.flatMap((item) => [item.guestAdminUserId, item.guestEmployeeId])
        }
      },
      data: {
        status: UserStatus.DEACTIVATED
      }
    })
  ]);
};

export const createOrReuseDemoAccess = async (input: DemoAccessInput & { ipAddress: string }) => {
  await expireDemoAccesses();

  const existing = await prisma.demoAccess.findFirst({
    where: {
      status: DemoAccessStatus.ACTIVE,
      expiresAt: {
        gt: new Date()
      },
      OR: [
        { deviceHash: input.deviceHash },
        { browserToken: input.browserToken },
        { ipAddress: input.ipAddress }
      ]
    },
    select: {
      id: true,
      companyId: true,
      guestAdminUserId: true,
      guestEmployeeId: true,
      expiresAt: true
    }
  });

  if (existing) {
    return {
      ...(await getUserSession(
        input.role === "admin" ? existing.guestAdminUserId : existing.guestEmployeeId
      )),
      demo: {
        companyId: existing.companyId,
        expiresAt: existing.expiresAt
      }
    };
  }

  const expiresAt = getExpiryDate();
  const company = await prisma.company.create({
    data: {
      companyName: `Thrive HQ Demo ${new Date().toISOString().slice(0, 10)}`
    }
  });
  const [adminPassword, employeePassword] = [makeDemoPassword(), makeDemoPassword()];
  const guestAdmin = await prisma.user.create({
    data: {
      companyId: company.id,
      fullName: "Guest Admin",
      email: `guest-admin-${company.id}@demo.thrivehq.local`,
      passwordHash: await hashPassword(adminPassword),
      role: Role.ADMIN,
      department: "People Operations",
      isDemo: true,
      demoExpiresAt: expiresAt
    }
  });
  const guestEmployee = await prisma.user.create({
    data: {
      companyId: company.id,
      fullName: "Guest Employee",
      email: `guest-employee-${company.id}@demo.thrivehq.local`,
      passwordHash: await hashPassword(employeePassword),
      role: Role.EMPLOYEE,
      department: "Customer Success",
      isDemo: true,
      demoExpiresAt: expiresAt,
      createdById: guestAdmin.id
    }
  });

  await prisma.demoAccess.create({
    data: {
      companyId: company.id,
      guestAdminUserId: guestAdmin.id,
      guestEmployeeId: guestEmployee.id,
      deviceHash: input.deviceHash,
      browserToken: input.browserToken,
      ipAddress: input.ipAddress,
      expiresAt
    }
  });

  await Promise.all([
    createDemoHistory(company.id, guestEmployee.id),
    createAuditLog({
      companyId: company.id,
      actorUserId: guestAdmin.id,
      action: "demo.access_created",
      entityType: "demo_access",
      entityId: company.id,
      metadata: {
        ipAddress: input.ipAddress,
        deviceHash: input.deviceHash
      }
    })
  ]);

  await rebuildAnalyticsSnapshot(company.id);

  return {
    ...(await getUserSession(input.role === "admin" ? guestAdmin.id : guestEmployee.id)),
    demo: {
      companyId: company.id,
      expiresAt
    }
  };
};
