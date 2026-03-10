import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

const backendRoot = path.resolve(__dirname, "../..");

dotenv.config({
  path: path.join(backendRoot, ".env")
});

const resolvedEnvironment = process.env.ENV ?? "development";

if (resolvedEnvironment !== "production") {
  if (process.env.DATABASE_URL === "file:./prisma/dev.db") {
    process.env.DATABASE_URL = "file:./dev.db";
  }

  process.env.DATABASE_URL ||= "file:./dev.db";
  process.env.JWT_SECRET ||= "development-only-jwt-secret-change-me";
  process.env.FRONTEND_URL ||= "http://localhost:5173,http://localhost:5174";
}

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  FRONTEND_URL: z.string().default("http://localhost:5173,http://localhost:5174"),
  DEV_SEED_TOKEN: z.string().optional(),
  PYTHON_BIN: z.string().default("python"),
  DEEPFACE_SAMPLE_FPS: z.coerce.number().int().min(1).default(1),
  DEEPFACE_MAX_FRAMES: z.coerce.number().int().min(1).max(12).default(5),
  DEMO_ACCESS_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  BACKGROUND_JOB_POLL_MS: z.coerce.number().int().min(500).default(3000)
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formatted = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("\n");

  throw new Error(`Invalid backend environment configuration:\n${formatted}`);
}

export const env = parsed.data;

process.env.DATABASE_URL = env.DATABASE_URL;
