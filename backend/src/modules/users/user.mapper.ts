import type { Company, Role, User } from "@prisma/client";
import type { AppRole } from "../../utils/jwt";

export const toAppRole = (role: Role): AppRole => (role === "ADMIN" ? "admin" : "employee");

type PublicUserShape = Pick<
  User,
  "id" | "email" | "fullName" | "role" | "department" | "status" | "isDemo" | "demoExpiresAt" | "createdAt"
> & {
  company: Pick<Company, "id" | "companyName">;
};

export const toPublicUser = (user: PublicUserShape) => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
  role: toAppRole(user.role),
  department: user.department,
  status: user.status.toLowerCase(),
  isDemo: user.isDemo,
  demoExpiresAt: user.demoExpiresAt,
  createdAt: user.createdAt,
  company: {
    id: user.company.id,
    name: user.company.companyName
  }
});
