import { app } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { startBackgroundWorker, stopBackgroundWorker } from "./services/background-worker.service";

const server = app.listen(env.PORT, () => {
  console.log(`Backend listening on http://localhost:${env.PORT}`);
});
startBackgroundWorker(env.BACKGROUND_JOB_POLL_MS);

const shutdown = async () => {
  server.close(async () => {
    stopBackgroundWorker();
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on("SIGINT", () => {
  void shutdown();
});

process.on("SIGTERM", () => {
  void shutdown();
});
