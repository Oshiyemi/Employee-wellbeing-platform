import type { CreateCheckInInput } from "./wellbeing.schemas";
import type { EmotionAggregate, RiskAssessment } from "./risk-engine";

export type RecommendationItem = {
  category: string;
  title: string;
  description: string;
  priority: number;
};

const pushUnique = (bucket: RecommendationItem[], item: RecommendationItem) => {
  const exists = bucket.some((entry) => entry.title === item.title);

  if (!exists) {
    bucket.push(item);
  }
};

export const buildRecommendations = (
  input: CreateCheckInInput,
  risk: RiskAssessment,
  emotionSummary?: EmotionAggregate | null
) => {
  const recommendations: RecommendationItem[] = [];

  if (risk.level === "CRITICAL" || risk.level === "HIGH") {
    pushUnique(recommendations, {
      category: "escalation",
      title: "Schedule a manager or HR wellbeing check-in",
      description:
        "Create a same-day conversation to review workload, safety, and support options.",
      priority: 100
    });
  }

  if (input.stressScore >= 4 || input.workloadScore >= 4) {
    pushUnique(recommendations, {
      category: "workload",
      title: "Rebalance priority load for the next 48 hours",
      description:
        "Reduce context switching, defer non-urgent tasks, and agree on one critical deliverable.",
      priority: 92
    });
  }

  if (input.sleepHours < 6 || input.energyScore <= 2) {
    pushUnique(recommendations, {
      category: "recovery",
      title: "Protect a recovery block",
      description:
        "Block time for rest, hydration, and a lower-meeting window to restore baseline energy.",
      priority: 88
    });
  }

  if (input.moodScore <= 2) {
    pushUnique(recommendations, {
      category: "support",
      title: "Encourage peer or mentor support",
      description:
        "Pair the employee with a trusted colleague or mentor for short, structured support.",
      priority: 84
    });
  }

  if (
    emotionSummary?.status === "success" &&
    ["sad", "fearful", "angry"].includes(emotionSummary.dominantEmotion ?? "")
  ) {
    pushUnique(recommendations, {
      category: "mental-health",
      title: "Offer confidential wellbeing resources",
      description:
        "Surface EAP, counselling, or clinical support options without waiting for another check-in.",
      priority: 95
    });
  }

  if (input.notes && input.notes.length > 40) {
    pushUnique(recommendations, {
      category: "reflection",
      title: "Review the journal notes with trend context",
      description:
        "Use the written reflection to identify repeated triggers and tailor the next intervention.",
      priority: 72
    });
  }

  if (!recommendations.length) {
    pushUnique(recommendations, {
      category: "maintenance",
      title: "Maintain current habits",
      description:
        "Keep the current routine and repeat a quick check-in later this week to confirm stability.",
      priority: 60
    });
  }

  return recommendations.sort((left, right) => right.priority - left.priority).slice(0, 5);
};
