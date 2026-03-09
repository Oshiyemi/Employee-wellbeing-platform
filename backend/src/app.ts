import cors from "cors";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { analyticsRouter } from "./modules/analytics/analytics.routes";
import { authRouter } from "./modules/auth/auth.routes";
import { devRouter } from "./modules/dev/dev.routes";
import { wellbeingRouter } from "./modules/wellbeing/wellbeing.routes";
import { ensureDirectory } from "./utils/fs";

const uploadDirectory = path.join(process.cwd(), "tmp", "uploads");

ensureDirectory(uploadDirectory);

export const app = express();

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: false
  })
);
app.use(helmet());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
  })
);

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    env: env.ENV
  });
});

app.use("/api/auth", authRouter);
app.use("/api/wellbeing", wellbeingRouter);
app.use("/api/admin", analyticsRouter);

if (env.ENV === "development") {
  app.use("/dev", devRouter);
}

app.use(notFoundHandler);
app.use(errorHandler);
