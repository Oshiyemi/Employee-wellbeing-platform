import type { RiskLevel, Role, User } from "@prisma/client";
import type { AppRole } from "../../utils/jwt";

export const toAppRole = (role: Role): AppRole => (role === "ADMIN" ? "admin" : "employee");

export const toAppRiskLevel = (riskLevel: RiskLevel) => riskLevel.toLowerCase();

type PublicUserShape = Pick<User, "id" | "email" | "fullName" | "role" | "createdAt">;

export const toPublicUser = (user: PublicUserShape) => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
  role: toAppRole(user.role),
  createdAt: user.createdAt
});
