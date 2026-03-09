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
import { demoRouter } from "./modules/demo/demo.routes";
import { docsRouter } from "./modules/docs/docs.routes";
import { notificationsRouter } from "./modules/notifications/notifications.routes";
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
app.use(
  "/api/demo",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20
  })
);

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    env: env.ENV,
    product: "Thrive HQ"
  });
});

app.use("/api", docsRouter);
app.use("/api/auth", authRouter);
app.use("/api/demo", demoRouter);
app.use("/api/employee", wellbeingRouter);
app.use("/api/admin", analyticsRouter);
app.use("/api/notifications", notificationsRouter);

if (env.ENV === "development") {
  app.use("/dev", devRouter);
}

app.use(notFoundHandler);
app.use(errorHandler);
