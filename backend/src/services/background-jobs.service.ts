import {
  BackgroundJobStatus,
  BackgroundJobType,
  type Prisma
} from "@prisma/client";
import { prisma } from "../config/prisma";

export type BackgroundJobPayload = Record<string, unknown>;

export const queueBackgroundJob = async (input: {
  companyId?: string;
  type: BackgroundJobType;
  payload: BackgroundJobPayload;
  availableAt?: Date;
}) =>
  prisma.backgroundJob.create({
    data: {
      companyId: input.companyId ?? null,
      type: input.type,
      payload: JSON.stringify(input.payload),
      availableAt: input.availableAt ?? new Date()
    }
  });

export const claimNextBackgroundJob = async () => {
  const nextJob = await prisma.backgroundJob.findFirst({
    where: {
      status: BackgroundJobStatus.QUEUED,
      availableAt: {
        lte: new Date()
      }
    },
    orderBy: {
      createdAt: "asc"
    }
  });

  if (!nextJob) {
    return null;
  }

  const claim = await prisma.backgroundJob.updateMany({
    where: {
      id: nextJob.id,
      status: BackgroundJobStatus.QUEUED
    },
    data: {
      status: BackgroundJobStatus.PROCESSING,
      attempts: {
        increment: 1
      }
    }
  });

  if (claim.count === 0) {
    return null;
  }

  return nextJob;
};

export const completeBackgroundJob = async (jobId: string) =>
  prisma.backgroundJob.update({
    where: { id: jobId },
    data: {
      status: BackgroundJobStatus.COMPLETED,
      processedAt: new Date(),
      lastError: null
    }
  });

export const failBackgroundJob = async (
  jobId: string,
  errorMessage: string,
  retryDelayMs = 15_000
) =>
  prisma.backgroundJob.update({
    where: { id: jobId },
    data: {
      status: BackgroundJobStatus.QUEUED,
      lastError: errorMessage,
      availableAt: new Date(Date.now() + retryDelayMs)
    }
  });

export const parseBackgroundJobPayload = <TPayload>(payload: string) =>
  JSON.parse(payload) as TPayload;
