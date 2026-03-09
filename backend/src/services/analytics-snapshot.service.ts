import { BurnoutRisk } from "@prisma/client";
import { prisma } from "../config/prisma";

type SnapshotPayload = {
  totalEmployees: number;
  totalCheckIns: number;
  averageWellbeingScore: number;
  highRiskEmployees: number;
  stressTrend: {
    date: string;
    averageStress: number;
    averageWellbeing: number;
    submissions: number;
  }[];
  moodDistribution: Record<string, number>;
  burnoutRiskDistribution: Record<string, number>;
  recentCheckIns: {
    id: string;
    createdAt: Date;
    fullName: string;
    department: string | null;
    wellbeingScore: number;
    burnoutRisk: string;
  }[];
};

const createDailyBuckets = (days: number) => {
  const buckets: SnapshotPayload["stressTrend"] = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    date.setHours(0, 0, 0, 0);
    buckets.push({
      date: date.toISOString().slice(0, 10),
      averageStress: 0,
      averageWellbeing: 0,
      submissions: 0
    });
  }

  return buckets;
};

export const rebuildAnalyticsSnapshot = async (companyId: string) => {
  const fourteenDaysAgo = new Date(Date.now() - 1000 * 60 * 60 * 24 * 14);
  const [totalEmployees, totalCheckIns, latestEntries, recentEntries, recentCheckIns] =
    await prisma.$transaction([
      prisma.user.count({
        where: {
          companyId,
          role: "EMPLOYEE",
          status: "ACTIVE"
        }
      }),
      prisma.wellbeingEntry.count({
        where: { companyId }
      }),
      prisma.user.findMany({
        where: {
          companyId,
          role: "EMPLOYEE",
          status: "ACTIVE"
        },
        select: {
          wellbeingEntries: {
            orderBy: {
              createdAt: "desc"
            },
            take: 1,
            select: {
              wellbeingScore: true,
              burnoutRisk: true
            }
          }
        }
      }),
      prisma.wellbeingEntry.findMany({
        where: {
          companyId,
          createdAt: {
            gte: fourteenDaysAgo
          }
        },
        orderBy: {
          createdAt: "asc"
        },
        select: {
          moodLevel: true,
          stressLevel: true,
          wellbeingScore: true,
          burnoutRisk: true,
          createdAt: true
        }
      }),
      prisma.wellbeingEntry.findMany({
        where: { companyId },
        orderBy: {
          createdAt: "desc"
        },
        take: 6,
        select: {
          id: true,
          createdAt: true,
          wellbeingScore: true,
          burnoutRisk: true,
          user: {
            select: {
              fullName: true,
              department: true
            }
          }
        }
      })
    ]);

  const latestEmployeeEntries = latestEntries
    .map((item) => item.wellbeingEntries[0] ?? null)
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  const averageWellbeingScore = latestEmployeeEntries.length
    ? Math.round(
        latestEmployeeEntries.reduce((sum, entry) => sum + entry.wellbeingScore, 0) /
          latestEmployeeEntries.length
      )
    : 0;
  const highRiskEmployees = latestEmployeeEntries.filter(
    (entry) =>
      entry.burnoutRisk === BurnoutRisk.HIGH || entry.burnoutRisk === BurnoutRisk.CRITICAL
  ).length;

  const stressTrend = createDailyBuckets(14);
  const trendMap = new Map(stressTrend.map((point) => [point.date, point]));
  const moodDistribution: Record<string, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const burnoutRiskDistribution: Record<string, number> = {
    low: 0,
    moderate: 0,
    high: 0,
    critical: 0
  };

  for (const entry of recentEntries) {
    const key = entry.createdAt.toISOString().slice(0, 10);
    const bucket = trendMap.get(key);

    if (bucket) {
      bucket.averageStress += entry.stressLevel;
      bucket.averageWellbeing += entry.wellbeingScore;
      bucket.submissions += 1;
    }

    moodDistribution[String(entry.moodLevel)] = (moodDistribution[String(entry.moodLevel)] ?? 0) + 1;
    burnoutRiskDistribution[entry.burnoutRisk.toLowerCase()] =
      (burnoutRiskDistribution[entry.burnoutRisk.toLowerCase()] ?? 0) + 1;
  }

  const normalizedTrend = stressTrend.map((point) => ({
    ...point,
    averageStress: point.submissions ? Number((point.averageStress / point.submissions).toFixed(1)) : 0,
    averageWellbeing: point.submissions
      ? Math.round(point.averageWellbeing / point.submissions)
      : 0
  }));

  const snapshot = {
    totalEmployees,
    totalCheckIns,
    averageWellbeingScore,
    highRiskEmployees,
    stressTrend: normalizedTrend,
    moodDistribution,
    burnoutRiskDistribution,
    recentCheckIns: recentCheckIns.map((entry) => ({
      id: entry.id,
      createdAt: entry.createdAt,
      fullName: entry.user.fullName,
      department: entry.user.department,
      wellbeingScore: entry.wellbeingScore,
      burnoutRisk: entry.burnoutRisk.toLowerCase()
    }))
  };

  await prisma.analyticsSnapshot.upsert({
    where: { companyId },
    create: {
      companyId,
      totalEmployees: snapshot.totalEmployees,
      totalCheckIns: snapshot.totalCheckIns,
      averageWellbeingScore: snapshot.averageWellbeingScore,
      highRiskEmployees: snapshot.highRiskEmployees,
      stressTrend: JSON.stringify(snapshot.stressTrend),
      moodDistribution: JSON.stringify(snapshot.moodDistribution),
      burnoutRiskDistribution: JSON.stringify(snapshot.burnoutRiskDistribution),
      recentCheckIns: JSON.stringify(snapshot.recentCheckIns)
    },
    update: {
      totalEmployees: snapshot.totalEmployees,
      totalCheckIns: snapshot.totalCheckIns,
      averageWellbeingScore: snapshot.averageWellbeingScore,
      highRiskEmployees: snapshot.highRiskEmployees,
      stressTrend: JSON.stringify(snapshot.stressTrend),
      moodDistribution: JSON.stringify(snapshot.moodDistribution),
      burnoutRiskDistribution: JSON.stringify(snapshot.burnoutRiskDistribution),
      recentCheckIns: JSON.stringify(snapshot.recentCheckIns)
    }
  });

  return snapshot;
};
