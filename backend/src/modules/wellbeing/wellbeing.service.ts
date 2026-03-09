import { BackgroundJobType, BurnoutRisk } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { createAuditLog } from "../../services/audit-log.service";
import { queueBackgroundJob } from "../../services/background-jobs.service";
import {
  buildPaginationMeta,
  resolvePagination,
  type PaginationInput
} from "../../utils/pagination";
import { buildRecommendation } from "./recommendation-engine";
import { buildRiskAssessment } from "./risk-engine";
import type { CreateCheckInInput } from "./wellbeing.schemas";

type EntryRecord = Awaited<ReturnType<typeof prisma.wellbeingEntry.findFirst>>;

const toPublicEntry = (entry: NonNullable<EntryRecord>) => ({
  id: entry.id,
  stressLevel: entry.stressLevel,
  moodLevel: entry.moodLevel,
  workloadLevel: entry.workloadLevel,
  sleepHours: entry.sleepHours,
  workLifeBalanceRating: entry.workLifeBalanceRating,
  jobSatisfaction: entry.jobSatisfaction,
  supportNeeded: entry.supportNeeded,
  notes: entry.notes,
  wellbeingScore: entry.wellbeingScore,
  burnoutRisk: entry.burnoutRisk.toLowerCase(),
  recommendation: entry.recommendation,
  experimentalEmotionSummary: entry.experimentalEmotionSummary
    ? JSON.parse(entry.experimentalEmotionSummary)
    : null,
  experimentalSignalStatus: entry.experimentalSignalStatus,
  experimentalMediaType: entry.experimentalMediaType,
  createdAt: entry.createdAt,
  updatedAt: entry.updatedAt
});

const buildReminder = (latestEntry?: NonNullable<EntryRecord> | null) => {
  if (!latestEntry) {
    return {
      status: "due",
      message: "You have not completed a check-in yet. Submit one today to establish your baseline."
    };
  }

  const daysSinceLastCheckIn = Math.floor(
    (Date.now() - latestEntry.createdAt.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (daysSinceLastCheckIn >= 3) {
    return {
      status: "due",
      message: "It has been a few days since your last check-in. Share an update to keep your wellbeing trend accurate."
    };
  }

  return {
    status: "up-to-date",
    message: "You are up to date. Keep the momentum with your next scheduled check-in."
  };
};

export const createCheckIn = async (input: {
  userId: string;
  companyId: string;
  actorUserId: string;
  values: CreateCheckInInput;
  experimentalMediaPath?: string;
  experimentalMediaType?: string;
}) => {
  const assessment = buildRiskAssessment(input.values);
  const recommendation = buildRecommendation(input.values, assessment);

  const entry = await prisma.wellbeingEntry.create({
    data: {
      userId: input.userId,
      companyId: input.companyId,
      stressLevel: input.values.stressLevel,
      moodLevel: input.values.moodLevel,
      workloadLevel: input.values.workloadLevel,
      sleepHours: input.values.sleepHours,
      workLifeBalanceRating: input.values.workLifeBalanceRating,
      jobSatisfaction: input.values.jobSatisfaction,
      supportNeeded: input.values.supportNeeded,
      notes: input.values.notes,
      wellbeingScore: assessment.wellbeingScore,
      burnoutRisk: assessment.burnoutRisk,
      recommendation,
      experimentalMediaPath: input.experimentalMediaPath,
      experimentalMediaType: input.experimentalMediaType,
      experimentalSignalStatus: input.experimentalMediaPath ? "queued" : "not_requested"
    }
  });

  await Promise.all([
    createAuditLog({
      companyId: input.companyId,
      actorUserId: input.actorUserId,
      action: "employee.check_in_submitted",
      entityType: "wellbeing_entry",
      entityId: entry.id,
      metadata: {
        burnoutRisk: entry.burnoutRisk,
        wellbeingScore: entry.wellbeingScore
      }
    }),
    queueBackgroundJob({
      companyId: input.companyId,
      type: BackgroundJobType.ANALYTICS_AGGREGATION,
      payload: {
        companyId: input.companyId
      }
    }),
    queueBackgroundJob({
      companyId: input.companyId,
      type: BackgroundJobType.NOTIFICATION_EVALUATION,
      payload: {
        companyId: input.companyId,
        userId: input.userId,
        entryId: entry.id
      }
    }),
    input.experimentalMediaPath
      ? queueBackgroundJob({
          companyId: input.companyId,
          type: BackgroundJobType.EMOTION_ANALYSIS,
          payload: {
            companyId: input.companyId,
            entryId: entry.id,
            filePath: input.experimentalMediaPath,
            mimeType: input.experimentalMediaType
          }
        })
      : Promise.resolve(null)
  ]);

  return toPublicEntry(entry);
};

export const getHistory = async (
  userId: string,
  companyId: string,
  pagination: PaginationInput
) => {
  const { page, pageSize, skip, take } = resolvePagination(pagination);
  const [entries, total] = await prisma.$transaction([
    prisma.wellbeingEntry.findMany({
      where: {
        userId,
        companyId
      },
      orderBy: {
        createdAt: "desc"
      },
      skip,
      take
    }),
    prisma.wellbeingEntry.count({
      where: {
        userId,
        companyId
      }
    })
  ]);

  return {
    entries: entries.map(toPublicEntry),
    pagination: buildPaginationMeta({
      total,
      page,
      pageSize
    })
  };
};

export const getEmployeeDashboard = async (userId: string, companyId: string) => {
  const [entries, totalCheckIns] = await prisma.$transaction([
    prisma.wellbeingEntry.findMany({
      where: {
        userId,
        companyId
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 10
    }),
    prisma.wellbeingEntry.count({
      where: {
        userId,
        companyId
      }
    })
  ]);

  const latestEntry = entries[0] ?? null;
  const averageWellbeingScore = entries.length
    ? Math.round(entries.reduce((sum, entry) => sum + entry.wellbeingScore, 0) / entries.length)
    : 0;
  const wellbeingSeries = [...entries]
    .reverse()
    .map((entry) => ({
      date: entry.createdAt.toISOString().slice(0, 10),
      value: entry.wellbeingScore
    }));
  const stressSeries = [...entries]
    .reverse()
    .map((entry) => ({
      date: entry.createdAt.toISOString().slice(0, 10),
      value: entry.stressLevel
    }));
  const moodDistribution = entries.reduce<Record<string, number>>(
    (accumulator, entry) => {
      accumulator[String(entry.moodLevel)] = (accumulator[String(entry.moodLevel)] ?? 0) + 1;
      return accumulator;
    },
    { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  );

  return {
    latestEntry: latestEntry ? toPublicEntry(latestEntry) : null,
    recentEntries: entries.map(toPublicEntry),
    stats: {
      totalCheckIns,
      averageWellbeingScore,
      latestBurnoutRisk: latestEntry?.burnoutRisk.toLowerCase() ?? "unknown"
    },
    charts: {
      wellbeingSeries,
      stressSeries,
      moodDistribution: Object.entries(moodDistribution).map(([label, count]) => ({
        label,
        count
      }))
    },
    recommendations: latestEntry
      ? [
          {
            title:
              latestEntry.burnoutRisk === BurnoutRisk.HIGH ||
              latestEntry.burnoutRisk === BurnoutRisk.CRITICAL
                ? "Priority support action"
                : "Suggested next step",
            description: latestEntry.recommendation
          }
        ]
      : [],
    reminder: buildReminder(latestEntry)
  };
};
