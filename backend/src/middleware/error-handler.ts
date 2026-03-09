import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/http-error";

export const notFoundHandler = (_req: Request, _res: Response, next: NextFunction) => {
  next(new HttpError(404, "Route not found"));
};

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  const statusCode = error instanceof HttpError ? error.statusCode : 500;
  const message =
    error instanceof Error ? error.message : "An unexpected server error occurred";

  res.status(statusCode).json({
    message,
    statusCode,
    details: error instanceof HttpError ? error.details : undefined
  });
};
