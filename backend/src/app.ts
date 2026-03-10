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

const configuredOrigins = env.FRONTEND_URL.split(",")
  .map((value) => value.trim())
  .filter(Boolean);

const isPrivateIpv4Hostname = (hostname: string) =>
  /^10\./.test(hostname) ||
  /^192\.168\./.test(hostname) ||
  /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname);

const isAllowedLocalOrigin = (origin: string) => {
  try {
    const { hostname, protocol } = new URL(origin);

    if (!["http:", "https:"].includes(protocol)) {
      return false;
    }

    return (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "::1" ||
      hostname === "[::1]" ||
      isPrivateIpv4Hostname(hostname)
    );
  } catch {
    return false;
  }
};

const isAllowedOrigin = (origin?: string) => {
  if (!origin) {
    return true;
  }

  if (configuredOrigins.includes(origin)) {
    return true;
  }

  return env.ENV !== "production" && isAllowedLocalOrigin(origin);
};

app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, isAllowedOrigin(origin));
    },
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
