import { Router } from "express";
import { env } from "../../config/env";
import {
  SeedAccountConflictError,
  SeedConfigurationError,
  SeedCredentialSyncError,
  seedAccounts
} from "../../services/seed.service";
import { asyncHandler } from "../../utils/async-handler";
import { HttpError } from "../../utils/http-error";

export const devRouter = Router();

const assertDevelopmentSeedAccess = (token: string | undefined) => {
  if (env.ENV !== "development") {
    throw new HttpError(404, "Route not found");
  }

  if (!env.DEV_SEED_TOKEN) {
    throw new HttpError(500, "DEV_SEED_TOKEN is not configured");
  }

  if (token !== env.DEV_SEED_TOKEN) {
    throw new HttpError(401, "Invalid dev seed token");
  }
};

const mapSeedError = (error: unknown): never => {
  if (
    error instanceof SeedConfigurationError ||
    error instanceof SeedCredentialSyncError ||
    error instanceof SeedAccountConflictError
  ) {
    throw new HttpError(400, error.message);
  }

  throw error;
};

devRouter.post(
  "/seed",
  asyncHandler(async (req, res) => {
    try {
      assertDevelopmentSeedAccess(req.header("x-dev-seed-token"));
      const results = await seedAccounts();

      res.status(200).json({
        message: "Seed completed",
        accounts: results.map((account) => ({
          role: account.role,
          email: account.email,
          status: account.status
        }))
      });
    } catch (error) {
      mapSeedError(error);
    }
  })
);

devRouter.post(
  "/seed/regenerate",
  asyncHandler(async (req, res) => {
    try {
      assertDevelopmentSeedAccess(req.header("x-dev-seed-token"));
      const results = await seedAccounts({ mode: "regenerate" });

      res.status(200).json({
        message: "Development credentials regenerated",
        accounts: results.map((account) => ({
          role: account.role,
          email: account.email,
          status: account.status
        }))
      });
    } catch (error) {
      mapSeedError(error);
    }
  })
);
