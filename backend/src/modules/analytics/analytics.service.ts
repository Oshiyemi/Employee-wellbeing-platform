import { Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import {
  buildPaginationMeta,
  resolvePagination,
  type PaginationInput
} from "../../utils/pagination";

const parseEmotion = (value?: string | null) => {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as {
      dominantEmotion?: string;
    };
  } catch {
    return null;
  }
};

const startOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

const createDailyBuckets = (days: number) => {
  const bucket: { date: string; averageRiskScore: number; count: number }[] = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    date.setHours(0, 0, 0, 0);

    bucket.push({
      date: date.toISOString().slice(0, 10),
      averageRiskScore: 0,
      count: 0
    });
  }

  return bucket;
};

const deriveTrend = (current?: number, previous?: number) => {
  if (current == null || previous == null) {
    return "stable";
  }

  const delta = current - previous;

  if (delta >= 7) {
    return "declining";
  }

  if (delta <= -7) {
    return "improving";
  }

  return "stable";
};

export const getAdminOverview = async () => {
  const sevenDaysAgo = new Date(Date.now() - 1000 * 60 * 60 * 24 * 7);
  const [totalEmployees, employees, recentEntries, todayEntries] = await prisma.$transaction([
    prisma.user.count({
      where: { role: Role.EMPLOYEE }
    }),
    prisma.user.findMany({
      where: { role: Role.EMPLOYEE },
      select: {
        id: true,
        fullName: true,
        email: true,
        wellbeingEntries: {
          orderBy: {
            createdAt: "desc"
          },
          take: 2,
          select: {
            riskScore: true,
            riskLevel: true,
            emotionSummary: true,
            createdAt: true
          }
        }
      }
    }),
    prisma.wellbeingEntry.findMany({
      where: {
        createdAt: {
          gte: sevenDaysAgo
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      select: {
        riskScore: true,
        createdAt: true
      }
    }),
    prisma.wellbeingEntry.count({
      where: {
        createdAt: {
          gte: startOfToday()
        }
      }
    })
  ]);

  const latestEntries = employees
    .map((employee) => employee.wellbeingEntries[0])
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  const averageRiskScore = latestEntries.length
    ? Math.round(latestEntries.reduce((sum, entry) => sum + entry.riskScore, 0) / latestEntries.length)
    : 0;

  const riskDistribution = latestEntries.reduce<Record<string, number>>(
    (accumulator, entry) => {
      const key = entry.riskLevel.toLowerCase();
      accumulator[key] = (accumulator[key] ?? 0) + 1;
      return accumulator;
    },
    { low: 0, medium: 0, high: 0, critical: 0 }
  );

  const criticalCount = latestEntries.filter((entry) => entry.riskLevel === "CRITICAL").length;
  const buckets = createDailyBuckets(7);
  const bucketMap = new Map(buckets.map((bucket) => [bucket.date, bucket]));

  for (const entry of recentEntries) {
    const key = entry.createdAt.toISOString().slice(0, 10);
    const bucket = bucketMap.get(key);

    if (bucket) {
      bucket.averageRiskScore += entry.riskScore;
      bucket.count += 1;
    }
  }

  const trend = buckets.map((bucket) => ({
    date: bucket.date,
    averageRiskScore: bucket.count ? Math.round(bucket.averageRiskScore / bucket.count) : 0,
    submissions: bucket.count
  }));

  const emotionSignals = latestEntries.reduce<Record<string, number>>((accumulator, entry) => {
    const dominantEmotion = parseEmotion(entry.emotionSummary)?.dominantEmotion;

    if (dominantEmotion) {
      accumulator[dominantEmotion] = (accumulator[dominantEmotion] ?? 0) + 1;
    }

    return accumulator;
  }, {});

  const highRiskEmployees = employees
    .map((employee) => ({
      id: employee.id,
      fullName: employee.fullName,
      email: employee.email,
      latestEntry: employee.wellbeingEntries[0] ?? null,
      previousEntry: employee.wellbeingEntries[1] ?? null
    }))
    .filter((employee) => (employee.latestEntry?.riskScore ?? 0) >= 60)
    .sort((left, right) => (right.latestEntry?.riskScore ?? 0) - (left.latestEntry?.riskScore ?? 0))
    .slice(0, 6)
    .map((employee) => ({
      id: employee.id,
      fullName: employee.fullName,
      email: employee.email,
      riskScore: employee.latestEntry?.riskScore ?? 0,
      riskLevel: employee.latestEntry?.riskLevel.toLowerCase() ?? "unknown",
      trend: deriveTrend(employee.latestEntry?.riskScore, employee.previousEntry?.riskScore),
      createdAt: employee.latestEntry?.createdAt ?? null
    }));

  return {
    summary: {
      totalEmployees,
      submittedToday: todayEntries,
      averageRiskScore,
      criticalCount
    },
    riskDistribution,
    trend,
    emotionSignals,
    highRiskEmployees
  };
};

export const getAdminEmployees = async (pagination: PaginationInput) => {
  const { page, pageSize, skip, take } = resolvePagination(pagination);
  const [total, employees] = await prisma.$transaction([
    prisma.user.count({
      where: { role: Role.EMPLOYEE }
    }),
    prisma.user.findMany({
      where: { role: Role.EMPLOYEE },
      orderBy: {
        fullName: "asc"
      },
      skip,
      take,
      select: {
        id: true,
        fullName: true,
        email: true,
        wellbeingEntries: {
          orderBy: {
            createdAt: "desc"
          },
          take: 2,
          select: {
            riskScore: true,
            riskLevel: true,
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
  const employeeIds = employees.map((employee) => employee.id);
  const averageRiskScores = employeeIds.length
    ? await prisma.wellbeingEntry.groupBy({
        by: ["userId"],
        where: {
          userId: {
            in: employeeIds
          }
        },
        _avg: {
          riskScore: true
        }
      })
    : [];
  const averageRiskScoreMap = new Map(
    averageRiskScores.map((entry) => [entry.userId, Math.round(entry._avg.riskScore ?? 0)])
  );

  return {
    employees: employees.map((employee) => {
      const latest = employee.wellbeingEntries[0];
      const previous = employee.wellbeingEntries[1];

      return {
        id: employee.id,
        fullName: employee.fullName,
        email: employee.email,
        totalCheckIns: employee._count.wellbeingEntries,
        averageRiskScore: averageRiskScoreMap.get(employee.id) ?? 0,
        latestRiskScore: latest?.riskScore ?? null,
        latestRiskLevel: latest?.riskLevel.toLowerCase() ?? "unknown",
        latestCheckInAt: latest?.createdAt ?? null,
        trend: deriveTrend(latest?.riskScore, previous?.riskScore)
      };
    }),
    pagination: buildPaginationMeta({
      total,
      page,
      pageSize
    })
  };
};
