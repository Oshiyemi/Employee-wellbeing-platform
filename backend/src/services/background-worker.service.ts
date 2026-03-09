import { BackgroundJobType } from "@prisma/client";
import { prisma } from "../config/prisma";
import {
  claimNextBackgroundJob,
  completeBackgroundJob,
  failBackgroundJob,
  parseBackgroundJobPayload
} from "./background-jobs.service";
import { rebuildAnalyticsSnapshot } from "./analytics-snapshot.service";
import { analyzeMediaWithDeepface, removeExperimentalMedia } from "./deepface.service";
import { createNotification, notifyCompanyAdmins } from "./notification.service";
import { expireDemoAccesses } from "../modules/demo/demo.service";

type WorkerState = {
  interval?: NodeJS.Timeout;
  isProcessing: boolean;
};

const state: WorkerState = {
  isProcessing: false
};

const evaluateNotifications = async (payload: {
  companyId: string;
  userId: string;
  entryId: string;
}) => {
  const [entry, recentEntries, user] = await prisma.$transaction([
    prisma.wellbeingEntry.findUnique({
      where: { id: payload.entryId }
    }),
    prisma.wellbeingEntry.findMany({
      where: {
        companyId: payload.companyId,
        userId: payload.userId
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 3
    }),
    prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        fullName: true
      }
    })
  ]);

  if (!entry || !user) {
    return;
  }

  if (["HIGH", "CRITICAL"].includes(entry.burnoutRisk)) {
    await notifyCompanyAdmins({
      companyId: payload.companyId,
      message: `${user.fullName} has a ${entry.burnoutRisk.toLowerCase()} burnout risk check-in.`,
      type: "HIGH_RISK"
    });
  }

  const repeatedHighStressCount = recentEntries.filter((item) => item.stressLevel >= 4).length;

  if (recentEntries.length >= 2 && repeatedHighStressCount >= 2) {
    await notifyCompanyAdmins({
      companyId: payload.companyId,
      message: `${user.fullName} has reported elevated stress repeatedly across recent check-ins.`,
      type: "REPEATED_STRESS"
    });
  }

  if (entry.supportNeeded || ["HIGH", "CRITICAL"].includes(entry.burnoutRisk)) {
    await createNotification({
      companyId: payload.companyId,
      userId: payload.userId,
      message: "Your latest Thrive HQ check-in has been flagged for proactive support follow-up.",
      type: "SYSTEM"
    });
  }
};

const processEmotionAnalysis = async (payload: {
  entryId: string;
  filePath?: string;
  mimeType?: string;
}) => {
  if (!payload.filePath) {
    return;
  }

  const emotionSummary = await analyzeMediaWithDeepface(payload.filePath, payload.mimeType);

  await prisma.wellbeingEntry.update({
    where: { id: payload.entryId },
    data: {
      experimentalEmotionSummary: JSON.stringify(emotionSummary),
      experimentalSignalStatus: emotionSummary.status,
      processedAt: new Date()
    }
  });

  await removeExperimentalMedia(payload.filePath);
};

const handlers: Record<
  BackgroundJobType,
  (payload: Record<string, unknown>) => Promise<void>
> = {
  ANALYTICS_AGGREGATION: async (payload) => {
    await rebuildAnalyticsSnapshot(String(payload.companyId));
  },
  NOTIFICATION_EVALUATION: async (payload) => {
    await evaluateNotifications({
      companyId: String(payload.companyId),
      userId: String(payload.userId),
      entryId: String(payload.entryId)
    });
  },
  EMOTION_ANALYSIS: async (payload) => {
    await processEmotionAnalysis({
      entryId: String(payload.entryId),
      filePath: typeof payload.filePath === "string" ? payload.filePath : undefined,
      mimeType: typeof payload.mimeType === "string" ? payload.mimeType : undefined
    });
  },
  DEMO_EXPIRY: async () => {
    await expireDemoAccesses();
  }
};

const processNextJob = async () => {
  if (state.isProcessing) {
    return;
  }

  state.isProcessing = true;

  try {
    await expireDemoAccesses();
    const job = await claimNextBackgroundJob();

    if (!job) {
      return;
    }

    const handler = handlers[job.type];

    if (!handler) {
      await completeBackgroundJob(job.id);
      return;
    }

    try {
      await handler(parseBackgroundJobPayload(job.payload));
      await completeBackgroundJob(job.id);
    } catch (error) {
      await failBackgroundJob(job.id, error instanceof Error ? error.message : "Job failed");
    }
  } finally {
    state.isProcessing = false;
  }
};

export const startBackgroundWorker = (pollMs: number) => {
  if (state.interval) {
    return;
  }

  state.interval = setInterval(() => {
    void processNextJob();
  }, pollMs);

  void processNextJob();
};

export const stopBackgroundWorker = () => {
  if (state.interval) {
    clearInterval(state.interval);
    state.interval = undefined;
  }
};
