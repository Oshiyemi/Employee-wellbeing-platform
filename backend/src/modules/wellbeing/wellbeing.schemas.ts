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

export const createCheckInSchema = z.object({
  moodScore: numericField("Mood score", 1, 5),
  stressScore: numericField("Stress score", 1, 5),
  sleepHours: numericField("Sleep hours", 0, 24),
  energyScore: numericField("Energy score", 1, 5),
  workloadScore: numericField("Workload score", 1, 5),
  notes: z
    .string()
    .trim()
    .max(1200, "Notes must be 1200 characters or fewer")
    .optional()
    .transform((value) => value || undefined)
});

export type CreateCheckInInput = z.infer<typeof createCheckInSchema>;
