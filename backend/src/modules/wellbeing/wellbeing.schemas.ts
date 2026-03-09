import { z } from "zod";

const numericField = (label: string, min: number, max: number) =>
  z.preprocess((value) => {
    if (typeof value === "number") {
      return value;
    }

    if (typeof value === "string" && value.trim() !== "") {
      return Number(value);
    }

    return value;
  }, z.number({ invalid_type_error: `${label} is required` }).min(min).max(max));

const booleanField = (label: string) =>
  z.preprocess((value) => {
    if (typeof value === "boolean") {
      return value;
    }

    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();

      if (["yes", "true", "1"].includes(normalized)) {
        return true;
      }

      if (["no", "false", "0"].includes(normalized)) {
        return false;
      }
    }

    return value;
  }, z.boolean({ invalid_type_error: `${label} must be yes or no` }));

export const createCheckInSchema = z.object({
  stressLevel: numericField("Stress level", 1, 5),
  moodLevel: numericField("Mood level", 1, 5),
  workloadLevel: numericField("Workload level", 1, 5),
  sleepHours: numericField("Sleep hours", 0, 14),
  workLifeBalanceRating: numericField("Work-life balance rating", 1, 5),
  jobSatisfaction: numericField("Job satisfaction", 1, 5),
  supportNeeded: booleanField("Support needed"),
  notes: z
    .string()
    .trim()
    .max(1200, "Notes must be 1200 characters or fewer")
    .optional()
    .transform((value) => value || undefined)
});

export type CreateCheckInInput = z.infer<typeof createCheckInSchema>;
