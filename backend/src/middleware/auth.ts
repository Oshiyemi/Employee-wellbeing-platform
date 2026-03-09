import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/http-error";
import { type AppRole, verifyToken } from "../utils/jwt";

export type AuthenticatedUser = {
  id: string;
  email: string;
  role: AppRole;
};

export type AuthenticatedRequest = Request & {
  auth?: AuthenticatedUser;
};

export const authenticate = (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    return next(new HttpError(401, "Missing or invalid authorization header"));
  }

  try {
    const token = header.replace("Bearer ", "");
    const payload = verifyToken(token);

    req.auth = {
      id: payload.sub,
      email: payload.email,
      role: payload.role
    };

    next();
  } catch {
    next(new HttpError(401, "Invalid or expired token"));
  }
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
