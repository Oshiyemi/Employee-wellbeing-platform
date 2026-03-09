import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { env } from "../config/env";
import type { EmotionAggregate } from "../modules/wellbeing/risk-engine";

export type DeepfaceResponse = EmotionAggregate & {
  source?: string;
};

const scriptPath = path.join(process.cwd(), "python", "analyze_media.py");

export const analyzeMediaWithDeepface = async (
  filePath?: string,
  mimeType?: string
): Promise<DeepfaceResponse | null> => {
  if (!filePath) {
    return {
      status: "skipped",
      analyzedFrames: 0,
      warnings: ["No media provided"],
      source: "none"
    };
  }

  try {
    const result = await new Promise<DeepfaceResponse>((resolve) => {
      const args = [
        scriptPath,
        "--input",
        filePath,
        "--sample-fps",
        String(env.DEEPFACE_SAMPLE_FPS),
        "--max-frames",
        String(env.DEEPFACE_MAX_FRAMES)
      ];

      const child = spawn(env.PYTHON_BIN, args, {
        cwd: process.cwd()
      });

      let stdout = "";
      let stderr = "";

      child.stdout.on("data", (chunk) => {
        stdout += chunk.toString();
      });

      child.stderr.on("data", (chunk) => {
        stderr += chunk.toString();
      });

      child.on("close", () => {
        try {
          const parsed = JSON.parse(stdout || "{}") as DeepfaceResponse;

          if (typeof parsed.status !== "string") {
            resolve({
              status: "unavailable",
              analyzedFrames: 0,
              warnings: [stderr || "DeepFace returned an empty response"],
              source: mimeType
            });
            return;
          }

          resolve({
            ...parsed,
            source: mimeType
          });
        } catch {
          resolve({
            status: "unavailable",
            analyzedFrames: 0,
            warnings: [stderr || "Unable to parse DeepFace response"],
            source: mimeType
          });
        }
      });

      child.on("error", (error) => {
        resolve({
          status: "unavailable",
          analyzedFrames: 0,
          warnings: [error.message],
          source: mimeType
        });
      });
    });

    return result;
  } finally {
    await fs.unlink(filePath).catch(() => undefined);
  }
};
