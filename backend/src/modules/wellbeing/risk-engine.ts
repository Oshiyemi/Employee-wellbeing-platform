import { RiskLevel } from "@prisma/client";

export type EmotionAggregate = {
  status: string;
  dominantEmotion?: string;
  emotions?: Record<string, number>;
  analyzedFrames?: number;
  warnings?: string[];
};

export type RiskAssessmentInput = {
  moodScore: number;
  stressScore: number;
  sleepHours: number;
  energyScore: number;
  workloadScore: number;
  sentimentScore: number;
  emotionSummary?: EmotionAggregate | null;
};

export type RiskAssessment = {
  score: number;
  level: RiskLevel;
  summary: string;
  drivers: string[];
};

const emotionRiskWeights: Record<string, number> = {
  angry: 7,
  fearful: 8,
  sad: 7,
  disgust: 6,
  surprise: 4,
  neutral: 2,
  happy: -4
};

export const buildRiskAssessment = (input: RiskAssessmentInput): RiskAssessment => {
  const drivers: string[] = [];

  const moodImpact = ((5 - input.moodScore) / 4) * 22;
  const stressImpact = ((input.stressScore - 1) / 4) * 24;
  const sleepImpact = Math.max(0, Math.min(1, (7 - input.sleepHours) / 5)) * 18;
  const energyImpact = ((5 - input.energyScore) / 4) * 16;
  const workloadImpact = ((input.workloadScore - 1) / 4) * 12;
  const sentimentImpact = Math.max(0, (-input.sentimentScore + 1) / 2) * 8;

  if (input.moodScore <= 2) {
    drivers.push("low self-reported mood");
  }

  if (input.stressScore >= 4) {
    drivers.push("elevated stress");
  }

  if (input.sleepHours < 6) {
    drivers.push("reduced sleep");
  }

  if (input.energyScore <= 2) {
    drivers.push("low energy");
  }

  if (input.workloadScore >= 4) {
    drivers.push("heavy workload");
  }

  if (input.sentimentScore < -0.2) {
    drivers.push("negative journal sentiment");
  }

  let emotionImpact = 0;

  if (input.emotionSummary?.status === "success" && input.emotionSummary.dominantEmotion) {
    emotionImpact = emotionRiskWeights[input.emotionSummary.dominantEmotion] ?? 0;

    if (emotionImpact > 0) {
      drivers.push(`emotion signal: ${input.emotionSummary.dominantEmotion}`);
    }
  }

  const rawScore =
    moodImpact +
    stressImpact +
    sleepImpact +
    energyImpact +
    workloadImpact +
    sentimentImpact +
    emotionImpact;

  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  let level: RiskLevel = RiskLevel.LOW;

  if (score >= 80) {
    level = RiskLevel.CRITICAL;
  } else if (score >= 60) {
    level = RiskLevel.HIGH;
  } else if (score >= 35) {
    level = RiskLevel.MEDIUM;
  }

  const summary =
    level === RiskLevel.CRITICAL
      ? "Immediate intervention is recommended based on the latest signals."
      : level === RiskLevel.HIGH
        ? "Risk is elevated and should be reviewed by a manager or wellbeing lead."
        : level === RiskLevel.MEDIUM
          ? "Moderate strain detected. Short-term support can help prevent escalation."
          : "Current wellbeing indicators are stable, with no acute risk detected.";

  return {
    score,
    level,
    summary,
    drivers
  };
};
