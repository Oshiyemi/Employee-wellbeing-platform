import jwt from "jsonwebtoken";
import { env } from "../config/env";

export type AppRole = "admin" | "employee";

export type TokenPayload = {
  sub: string;
  email: string;
  role: AppRole;
  companyId: string;
  isDemo: boolean;
};

export const signToken = (payload: TokenPayload) =>
  jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"]
  });

export const verifyToken = (token: string) => jwt.verify(token, env.JWT_SECRET) as TokenPayload;
