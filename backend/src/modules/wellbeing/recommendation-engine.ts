import type { BurnoutRisk } from "@prisma/client";
import type { CreateCheckInInput } from "./wellbeing.schemas";

export const buildRecommendation = (
  input: CreateCheckInInput,
  assessment: {
    burnoutRisk: BurnoutRisk;
  }
) => {
  if (assessment.burnoutRisk === "CRITICAL") {
    return "Schedule a same-day wellbeing review with HR, reduce immediate workload, and agree on a short support plan.";
  }

  if (assessment.burnoutRisk === "HIGH") {
    return "Rebalance priorities this week, reduce context switching, and offer direct manager or HR support.";
  }

  if (input.sleepHours < 6) {
    return "Protect recovery time this week and reduce non-essential meetings to rebuild energy.";
  }

  if (input.workLifeBalanceRating <= 2) {
    return "Review workload boundaries and create one concrete action to protect personal time this week.";
  }

  if (input.jobSatisfaction <= 2) {
    return "Create space for a manager check-in focused on role clarity, blockers, and support needs.";
  }

  if (input.supportNeeded) {
    return "Follow up on the requested support with a short, practical action plan and a check-in date.";
  }

  return "Maintain the current routine, keep visibility on workload, and complete another check-in in the next few days.";
};
