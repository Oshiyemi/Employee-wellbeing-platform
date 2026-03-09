import type { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma";
import { HttpError } from "../utils/http-error";
import { type AppRole, verifyToken } from "../utils/jwt";

export type AuthenticatedUser = {
  id: string;
  email: string;
  role: AppRole;
  companyId: string;
  isDemo: boolean;
};

export type AuthenticatedRequest = Request & {
  auth?: AuthenticatedUser;
};

const isDemoExpired = (demoExpiresAt?: Date | null) =>
  Boolean(demoExpiresAt && demoExpiresAt.getTime() <= Date.now());

export const authenticate = (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    return next(new HttpError(401, "Missing or invalid authorization header"));
  }

  void (async () => {
    const token = header.replace("Bearer ", "");
    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        companyId: true,
        status: true,
        isDemo: true,
        demoExpiresAt: true
      }
    });

    if (!user) {
      throw new HttpError(401, "User session is no longer valid");
    }

    if (user.status !== "ACTIVE") {
      throw new HttpError(403, "This account is deactivated");
    }

    if (user.isDemo && isDemoExpired(user.demoExpiresAt)) {
      throw new HttpError(403, "This demo access has expired");
    }

    req.auth = {
      id: user.id,
      email: user.email,
      role: user.role === "ADMIN" ? "admin" : "employee",
      companyId: user.companyId,
      isDemo: user.isDemo
    };

    next();
  })().catch((error) => {
    if (error instanceof HttpError) {
      next(error);
      return;
    }

    next(new HttpError(401, "Invalid or expired token"));
  });
};

export const requireRole =
  (...roles: AppRole[]) =>
  (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(new HttpError(401, "Authentication required"));
    }

    if (!roles.includes(req.auth.role)) {
      return next(new HttpError(403, "You do not have access to this resource"));
    }

    next();
  };
