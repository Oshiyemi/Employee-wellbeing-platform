import { BurnoutRisk } from "@prisma/client";

export type CheckInAssessmentInput = {
  stressLevel: number;
  moodLevel: number;
  workloadLevel: number;
  sleepHours: number;
  workLifeBalanceRating: number;
  jobSatisfaction: number;
  supportNeeded: boolean;
};

export type CheckInAssessment = {
  wellbeingScore: number;
  burnoutRisk: BurnoutRisk;
  drivers: string[];
  summary: string;
};

const sleepScore = (sleepHours: number) => {
  if (sleepHours >= 8) {
    return 5;
  }

  if (sleepHours >= 7) {
    return 4;
  }

  if (sleepHours >= 6) {
    return 3;
  }

  if (sleepHours >= 5) {
    return 2;
  }

  return 1;
};

export const buildRiskAssessment = (input: CheckInAssessmentInput): CheckInAssessment => {
  const recoveredSleepScore = sleepScore(input.sleepHours);
  const positiveSignal =
    input.moodLevel * 7 +
    recoveredSleepScore * 5 +
    input.workLifeBalanceRating * 5 +
    input.jobSatisfaction * 5;
  const strainSignal =
    input.stressLevel * 7 +
    input.workloadLevel * 5 +
    (input.supportNeeded ? 8 : 0);
  const rawScore = Math.round(positiveSignal - strainSignal + 45);
  const wellbeingScore = Math.max(0, Math.min(100, rawScore));
  const drivers: string[] = [];

  if (input.stressLevel >= 4) {
    drivers.push("elevated stress");
  }

  if (input.workloadLevel >= 4) {
    drivers.push("heavy workload");
  }

  if (input.sleepHours < 6) {
    drivers.push("limited recovery sleep");
  }

  if (input.workLifeBalanceRating <= 2) {
    drivers.push("poor work-life balance");
  }

  if (input.jobSatisfaction <= 2) {
    drivers.push("low job satisfaction");
  }

  if (input.supportNeeded) {
    drivers.push("employee requested support");
  }

  let burnoutRisk: BurnoutRisk = BurnoutRisk.LOW;

  if (wellbeingScore <= 35 || (input.stressLevel === 5 && input.supportNeeded)) {
    burnoutRisk = BurnoutRisk.CRITICAL;
  } else if (wellbeingScore <= 55 || input.stressLevel === 5) {
    burnoutRisk = BurnoutRisk.HIGH;
  } else if (wellbeingScore <= 74) {
    burnoutRisk = BurnoutRisk.MODERATE;
  }

  const summary =
    burnoutRisk === BurnoutRisk.CRITICAL
      ? "Immediate support is recommended based on today's signals."
      : burnoutRisk === BurnoutRisk.HIGH
        ? "Burnout risk is elevated and should be reviewed by an HR or people lead."
        : burnoutRisk === BurnoutRisk.MODERATE
          ? "Some strain is emerging. Proactive support could prevent escalation."
          : "Current signals suggest stable wellbeing overall.";

  return {
    wellbeingScore,
    burnoutRisk,
    drivers,
    summary
  };
};
