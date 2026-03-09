import type { Recommendation, WellbeingEntry } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { analyzeSentiment } from "../../utils/sentiment";
import {
  buildPaginationMeta,
  resolvePagination,
  type PaginationInput
} from "../../utils/pagination";
import type { DeepfaceResponse } from "../../services/deepface.service";
import { buildRecommendations } from "./recommendation-engine";
import { buildRiskAssessment } from "./risk-engine";
import type { CreateCheckInInput } from "./wellbeing.schemas";

type EntryWithRecommendations = WellbeingEntry & {
  recommendations: Recommendation[];
};

const parseJson = <T>(value?: string | null): T | null => {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
};

const toPublicEntry = (entry: EntryWithRecommendations) => ({
  id: entry.id,
  moodScore: entry.moodScore,
  stressScore: entry.stressScore,
  sleepHours: entry.sleepHours,
  energyScore: entry.energyScore,
  workloadScore: entry.workloadScore,
  notes: entry.notes,
  sentimentScore: entry.sentimentScore,
  riskScore: entry.riskScore,
  riskLevel: entry.riskLevel.toLowerCase(),
  aiSummary: entry.aiSummary,
  emotionSummary: parseJson(entry.emotionSummary),
  deepfaceStatus: entry.deepfaceStatus,
  mediaType: entry.mediaType,
  recommendationSnapshot: parseJson(entry.recommendationSnapshot),
  recommendations: entry.recommendations.map((recommendation) => ({
    id: recommendation.id,
    category: recommendation.category,
    title: recommendation.title,
    description: recommendation.description,
    priority: recommendation.priority,
    createdAt: recommendation.createdAt
  })),
  createdAt: entry.createdAt,
  updatedAt: entry.updatedAt
});

const deriveTrend = (latestRisk?: number, previousRisk?: number) => {
  if (latestRisk == null || previousRisk == null) {
    return "stable";
  }

  const delta = latestRisk - previousRisk;

  if (delta >= 7) {
    return "declining";
  }

  if (delta <= -7) {
    return "improving";
  }

  return "stable";
};

export const createCheckIn = async (
  userId: string,
  input: CreateCheckInInput,
  deepface?: DeepfaceResponse | null,
  mediaType?: string
) => {
  const sentimentScore = analyzeSentiment(input.notes);
  const risk = buildRiskAssessment({
    ...input,
    sentimentScore,
    emotionSummary: deepface ?? undefined
  });
  const recommendations = buildRecommendations(input, risk, deepface ?? undefined);

  const entry = await prisma.$transaction(async (tx) => {
    const createdEntry = await tx.wellbeingEntry.create({
      data: {
        userId,
        moodScore: input.moodScore,
        stressScore: input.stressScore,
        sleepHours: input.sleepHours,
        energyScore: input.energyScore,
        workloadScore: input.workloadScore,
        notes: input.notes,
        sentimentScore,
        riskScore: risk.score,
        riskLevel: risk.level,
        aiSummary: `${risk.summary} Primary drivers: ${risk.drivers.join(", ") || "none"}.`,
        emotionSummary: deepface ? JSON.stringify(deepface) : null,
        deepfaceStatus: deepface?.status ?? "skipped",
        mediaType: mediaType ?? null,
        recommendationSnapshot: JSON.stringify(recommendations)
      }
    });

    if (recommendations.length) {
      await tx.recommendation.createMany({
        data: recommendations.map((recommendation) => ({
          userId,
          entryId: createdEntry.id,
          category: recommendation.category,
          title: recommendation.title,
          description: recommendation.description,
          priority: recommendation.priority
        }))
      });
    }

    return tx.wellbeingEntry.findUniqueOrThrow({
      where: { id: createdEntry.id },
      include: {
        recommendations: {
          orderBy: {
            priority: "desc"
          }
        }
      }
    });
  });

  return toPublicEntry(entry);
};

export const getHistory = async (userId: string, pagination: PaginationInput) => {
  const { page, pageSize, skip, take } = resolvePagination(pagination);
  const [entries, total] = await prisma.$transaction([
    prisma.wellbeingEntry.findMany({
      where: { userId },
      include: {
        recommendations: {
          orderBy: {
            priority: "desc"
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      skip,
      take
    }),
    prisma.wellbeingEntry.count({
      where: { userId }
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

export const getRecommendations = async (userId: string) => {
  const recommendations = await prisma.recommendation.findMany({
    where: { userId },
    orderBy: [
      { priority: "desc" },
      { createdAt: "desc" }
    ],
    take: 10
  });

  return recommendations.map((recommendation) => ({
    id: recommendation.id,
    category: recommendation.category,
    title: recommendation.title,
    description: recommendation.description,
    priority: recommendation.priority,
    createdAt: recommendation.createdAt
  }));
};

export const getOverview = async (userId: string) => {
  const [entries, totalCheckIns] = await prisma.$transaction([
    prisma.wellbeingEntry.findMany({
      where: { userId },
      include: {
        recommendations: {
          orderBy: {
            priority: "desc"
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 8
    }),
    prisma.wellbeingEntry.count({
      where: { userId }
    })
  ]);

  const latest = entries[0];
  const previous = entries[1];
  const publicEntries = entries.map(toPublicEntry);
  const averageRiskScore = entries.length
    ? Math.round(entries.reduce((sum, entry) => sum + entry.riskScore, 0) / entries.length)
    : 0;

  return {
    latestEntry: latest ? toPublicEntry(latest) : null,
    recentEntries: publicEntries,
    recommendations:
      latest?.recommendations.map((recommendation) => ({
        id: recommendation.id,
        category: recommendation.category,
        title: recommendation.title,
        description: recommendation.description,
        priority: recommendation.priority,
        createdAt: recommendation.createdAt
      })) ?? [],
    stats: {
      totalCheckIns,
      averageRiskScore,
      latestTrend: deriveTrend(latest?.riskScore, previous?.riskScore),
      latestRiskLevel: latest?.riskLevel.toLowerCase() ?? "unknown"
    }
  };
};
