import dotenv from "dotenv";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import {
  SeedAccountConflictError,
  SeedConfigurationError,
  SeedCredentialSyncError,
  seedAccounts
} from "../services/seed.service";

dotenv.config();

const regenerateCredentials = process.argv.includes("--regenerate");

const run = async () => {
  try {
    const accounts = await seedAccounts({
      mode: regenerateCredentials ? "regenerate" : "ensure"
    });

    console.log(
      regenerateCredentials ? "Development credentials regenerated." : "Seed complete."
    );

    for (const account of accounts) {
      console.log(`- ${account.role}: ${account.email} (${account.status})`);
    }

    if (env.ENV !== "production") {
      console.log("");
      console.log("Development credentials were written to dev-login-credentials.txt.");
    }
  } catch (error) {
    if (
      error instanceof SeedConfigurationError ||
      error instanceof SeedCredentialSyncError ||
      error instanceof SeedAccountConflictError
    ) {
      console.error(error.message);
      process.exitCode = 1;
      return;
    }

    if (error instanceof Error) {
      console.error(error.message);
      process.exitCode = 1;
      return;
    }

    console.error("Seed failed.");
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
};

void run();
