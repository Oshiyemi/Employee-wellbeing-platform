import { BackgroundJobType, BurnoutRisk, Role, UserStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { rebuildAnalyticsSnapshot } from "../../services/analytics-snapshot.service";
import { createAuditLog } from "../../services/audit-log.service";
import { queueBackgroundJob } from "../../services/background-jobs.service";
import { HttpError } from "../../utils/http-error";
import {
  buildPaginationMeta,
  resolvePagination,
  type PaginationInput
} from "../../utils/pagination";
import { hashPassword } from "../../utils/password";

const parseJson = <T>(value: string, fallback: T) => {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

const toEmployeeSummary = (employee: {
  id: string;
  fullName: string;
  email: string;
  department: string | null;
  status: UserStatus;
  wellbeingEntries: {
    wellbeingScore: number;
    burnoutRisk: BurnoutRisk;
    createdAt: Date;
  }[];
  _count: {
    wellbeingEntries: number;
  };
}) => {
  const latest = employee.wellbeingEntries[0] ?? null;

  return {
    id: employee.id,
    fullName: employee.fullName,
    email: employee.email,
    department: employee.department,
    status: employee.status.toLowerCase(),
    totalCheckIns: employee._count.wellbeingEntries,
    latestWellbeingScore: latest?.wellbeingScore ?? null,
    latestBurnoutRisk: latest?.burnoutRisk.toLowerCase() ?? "unknown",
    latestCheckInAt: latest?.createdAt ?? null
  };
};

const getCompanySnapshot = async (companyId: string) => {
  const snapshot = await prisma.analyticsSnapshot.findUnique({
    where: { companyId }
  });

  if (!snapshot) {
    return rebuildAnalyticsSnapshot(companyId);
  }

  return {
    totalEmployees: snapshot.totalEmployees,
    totalCheckIns: snapshot.totalCheckIns,
    averageWellbeingScore: snapshot.averageWellbeingScore,
    highRiskEmployees: snapshot.highRiskEmployees,
    stressTrend: parseJson(snapshot.stressTrend, [] as never[]),
    moodDistribution: parseJson(snapshot.moodDistribution, {} as Record<string, number>),
    burnoutRiskDistribution: parseJson(
      snapshot.burnoutRiskDistribution,
      {} as Record<string, number>
    ),
    recentCheckIns: parseJson(snapshot.recentCheckIns, [] as never[])
  };
};

export const getAdminOverview = async (input: {
  companyId: string;
  adminUserId: string;
}) => {
  const [snapshot, employees, alerts] = await Promise.all([
    getCompanySnapshot(input.companyId),
    prisma.user.findMany({
      where: {
        companyId: input.companyId,
        role: Role.EMPLOYEE,
        status: UserStatus.ACTIVE
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        department: true,
        wellbeingEntries: {
          orderBy: {
            createdAt: "desc"
          },
          take: 1,
          select: {
            wellbeingScore: true,
            burnoutRisk: true,
            createdAt: true
          }
        }
      }
    }),
    prisma.notification.findMany({
      where: {
        companyId: input.companyId,
        userId: input.adminUserId
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 6
    })
  ]);

  const highRiskEmployees = employees
    .map((employee) => ({
      id: employee.id,
      fullName: employee.fullName,
      email: employee.email,
      department: employee.department,
      latestEntry: employee.wellbeingEntries[0] ?? null
    }))
    .filter(
      (employee) =>
        employee.latestEntry?.burnoutRisk === BurnoutRisk.HIGH ||
        employee.latestEntry?.burnoutRisk === BurnoutRisk.CRITICAL
    )
    .sort(
      (left, right) =>
        (right.latestEntry?.wellbeingScore ?? 0) - (left.latestEntry?.wellbeingScore ?? 0)
    )
    .slice(0, 6)
    .map((employee) => ({
      id: employee.id,
      fullName: employee.fullName,
      email: employee.email,
      department: employee.department,
      wellbeingScore: employee.latestEntry?.wellbeingScore ?? 0,
      burnoutRisk: employee.latestEntry?.burnoutRisk.toLowerCase() ?? "unknown",
      createdAt: employee.latestEntry?.createdAt ?? null
    }));

  await createAuditLog({
    companyId: input.companyId,
    actorUserId: input.adminUserId,
    action: "admin.viewed_analytics",
    entityType: "analytics",
    entityId: input.companyId
  });

  return {
    summary: {
      totalEmployees: snapshot.totalEmployees,
      totalCheckIns: snapshot.totalCheckIns,
      averageWellbeingScore: snapshot.averageWellbeingScore,
      highRiskEmployees: snapshot.highRiskEmployees
    },
    charts: {
      stressTrend: snapshot.stressTrend,
      moodDistribution: snapshot.moodDistribution,
      burnoutRiskDistribution: snapshot.burnoutRiskDistribution
    },
    highRiskEmployees,
    recentCheckIns: snapshot.recentCheckIns,
    alerts: alerts.map((alert) => ({
      id: alert.id,
      message: alert.message,
      type: alert.type.toLowerCase(),
      readStatus: alert.readStatus,
      createdAt: alert.createdAt
    }))
  };
};

export const getAdminEmployees = async (input: {
  companyId: string;
  pagination: PaginationInput;
  search?: string;
}) => {
  const { page, pageSize, skip, take } = resolvePagination(input.pagination);
  const search = input.search?.trim();
  const where = {
    companyId: input.companyId,
    role: Role.EMPLOYEE,
    ...(search
      ? {
          OR: [
            { fullName: { contains: search } },
            { email: { contains: search } },
            { department: { contains: search } }
          ]
        }
      : {})
  };
  const [total, employees] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: [{ status: "asc" }, { fullName: "asc" }],
      skip,
      take,
      select: {
        id: true,
        fullName: true,
        email: true,
        department: true,
        status: true,
        wellbeingEntries: {
          orderBy: {
            createdAt: "desc"
          },
          take: 1,
          select: {
            wellbeingScore: true,
            burnoutRisk: true,
            createdAt: true
          }
        },
        _count: {
          select: {
            wellbeingEntries: true
          }
        }
      }
    })
  ]);

  return {
    employees: employees.map(toEmployeeSummary),
    pagination: buildPaginationMeta({
      total,
      page,
      pageSize
    })
  };
};

export const getEmployeeProfile = async (input: {
  companyId: string;
  adminUserId: string;
  employeeId: string;
  pagination: PaginationInput;
}) => {
  const employee = await prisma.user.findFirst({
    where: {
      id: input.employeeId,
      companyId: input.companyId,
      role: Role.EMPLOYEE
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      department: true,
      status: true,
      createdAt: true
    }
  });

  if (!employee) {
    throw new HttpError(404, "Employee not found");
  }

  const { page, pageSize, skip, take } = resolvePagination(input.pagination);
  const [entries, total] = await prisma.$transaction([
    prisma.wellbeingEntry.findMany({
      where: {
        userId: input.employeeId,
        companyId: input.companyId
      },
      orderBy: {
        createdAt: "desc"
      },
      skip,
      take
    }),
    prisma.wellbeingEntry.count({
      where: {
        userId: input.employeeId,
        companyId: input.companyId
      }
    })
  ]);

  await createAuditLog({
    companyId: input.companyId,
    actorUserId: input.adminUserId,
    action: "admin.viewed_employee_profile",
    entityType: "user",
    entityId: input.employeeId
  });

  return {
    employee,
    history: {
      entries: entries.map((entry) => ({
        id: entry.id,
        wellbeingScore: entry.wellbeingScore,
        burnoutRisk: entry.burnoutRisk.toLowerCase(),
        stressLevel: entry.stressLevel,
        moodLevel: entry.moodLevel,
        workloadLevel: entry.workloadLevel,
        sleepHours: entry.sleepHours,
        workLifeBalanceRating: entry.workLifeBalanceRating,
        jobSatisfaction: entry.jobSatisfaction,
        supportNeeded: entry.supportNeeded,
        recommendation: entry.recommendation,
        notes: entry.notes,
        createdAt: entry.createdAt
      })),
      pagination: buildPaginationMeta({
        total,
        page,
        pageSize
      })
    }
  };
};

export const createEmployee = async (input: {
  companyId: string;
  actorUserId: string;
  fullName: string;
  email: string;
  password: string;
  department?: string;
}) => {
  const existing = await prisma.user.findUnique({
    where: {
      email: input.email.toLowerCase()
    }
  });

  if (existing) {
    throw new HttpError(409, "An account already exists for that email");
  }

  const employee = await prisma.user.create({
    data: {
      companyId: input.companyId,
      fullName: input.fullName.trim(),
      email: input.email.toLowerCase(),
      passwordHash: await hashPassword(input.password),
      role: Role.EMPLOYEE,
      department: input.department?.trim() || null,
      createdById: input.actorUserId
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      department: true,
      status: true,
      wellbeingEntries: {
        take: 1,
        orderBy: {
          createdAt: "desc"
        },
        select: {
          wellbeingScore: true,
          burnoutRisk: true,
          createdAt: true
        }
      },
      _count: {
        select: {
          wellbeingEntries: true
        }
      }
    }
  });

  await Promise.all([
    createAuditLog({
      companyId: input.companyId,
      actorUserId: input.actorUserId,
      action: "admin.created_employee",
      entityType: "user",
      entityId: employee.id,
      metadata: {
        email: employee.email,
        department: employee.department
      }
    }),
    queueBackgroundJob({
      companyId: input.companyId,
      type: BackgroundJobType.ANALYTICS_AGGREGATION,
      payload: {
        companyId: input.companyId
      }
    })
  ]);

  return toEmployeeSummary(employee);
};

export const updateEmployee = async (input: {
  companyId: string;
  actorUserId: string;
  employeeId: string;
  fullName: string;
  department?: string;
}) => {
  const employee = await prisma.user.findFirst({
    where: {
      id: input.employeeId,
      companyId: input.companyId,
      role: Role.EMPLOYEE
    }
  });

  if (!employee) {
    throw new HttpError(404, "Employee not found");
  }

  const updated = await prisma.user.update({
    where: {
      id: input.employeeId
    },
    data: {
      fullName: input.fullName.trim(),
      department: input.department?.trim() || null
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      department: true,
      status: true,
      wellbeingEntries: {
        take: 1,
        orderBy: {
          createdAt: "desc"
        },
        select: {
          wellbeingScore: true,
          burnoutRisk: true,
          createdAt: true
        }
      },
      _count: {
        select: {
          wellbeingEntries: true
        }
      }
    }
  });

  await createAuditLog({
    companyId: input.companyId,
    actorUserId: input.actorUserId,
    action: "admin.updated_employee",
    entityType: "user",
    entityId: input.employeeId
  });

  return toEmployeeSummary(updated);
};

export const deactivateEmployee = async (input: {
  companyId: string;
  actorUserId: string;
  employeeId: string;
}) => {
  const employee = await prisma.user.findFirst({
    where: {
      id: input.employeeId,
      companyId: input.companyId,
      role: Role.EMPLOYEE
    }
  });

  if (!employee) {
    throw new HttpError(404, "Employee not found");
  }

  await prisma.user.update({
    where: { id: input.employeeId },
    data: {
      status: UserStatus.DEACTIVATED
    }
  });

  await Promise.all([
    createAuditLog({
      companyId: input.companyId,
      actorUserId: input.actorUserId,
      action: "admin.deactivated_employee",
      entityType: "user",
      entityId: input.employeeId
    }),
    queueBackgroundJob({
      companyId: input.companyId,
      type: BackgroundJobType.ANALYTICS_AGGREGATION,
      payload: {
        companyId: input.companyId
      }
    })
  ]);
};

export const resetEmployeePassword = async (input: {
  companyId: string;
  actorUserId: string;
  employeeId: string;
  password: string;
}) => {
  const employee = await prisma.user.findFirst({
    where: {
      id: input.employeeId,
      companyId: input.companyId,
      role: Role.EMPLOYEE
    }
  });

  if (!employee) {
    throw new HttpError(404, "Employee not found");
  }

  await prisma.user.update({
    where: { id: input.employeeId },
    data: {
      passwordHash: await hashPassword(input.password)
    }
  });

  await createAuditLog({
    companyId: input.companyId,
    actorUserId: input.actorUserId,
    action: "admin.reset_employee_password",
    entityType: "user",
    entityId: input.employeeId
  });
};

export const getAuditLogs = async (input: {
  companyId: string;
  pagination: PaginationInput;
}) => {
  const { page, pageSize, skip, take } = resolvePagination(input.pagination);
  const [logs, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where: {
        companyId: input.companyId
      },
      include: {
        actor: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        }
      },
      orderBy: {
        timestamp: "desc"
      },
      skip,
      take
    }),
    prisma.auditLog.count({
      where: {
        companyId: input.companyId
      }
    })
  ]);

  return {
    logs: logs.map((log) => ({
      id: log.id,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      actor: log.actor,
      timestamp: log.timestamp
    })),
    pagination: buildPaginationMeta({
      total,
      page,
      pageSize
    })
  };
};
