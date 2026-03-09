import { prisma } from "../../config/prisma";
import { HttpError } from "../../utils/http-error";
import { signToken } from "../../utils/jwt";
import { verifyPassword } from "../../utils/password";
import { toAppRole, toPublicUser } from "../users/user.mapper";
import type { LoginInput } from "./auth.schemas";

const buildAuthResponse = (user: {
  id: string;
  email: string;
  fullName: string;
  role: "ADMIN" | "EMPLOYEE";
  department: string | null;
  status: "ACTIVE" | "DEACTIVATED";
  isDemo: boolean;
  demoExpiresAt: Date | null;
  createdAt: Date;
  company: {
    id: string;
    companyName: string;
  };
}) => ({
  token: signToken({
    sub: user.id,
    email: user.email,
    role: toAppRole(user.role),
    companyId: user.company.id,
    isDemo: user.isDemo
  }),
  user: toPublicUser(user)
});

const assertAccountIsAccessible = (user: {
  status: "ACTIVE" | "DEACTIVATED";
  isDemo: boolean;
  demoExpiresAt: Date | null;
}) => {
  if (user.status !== "ACTIVE") {
    throw new HttpError(403, "This account is deactivated");
  }

  if (user.isDemo && user.demoExpiresAt && user.demoExpiresAt.getTime() <= Date.now()) {
    throw new HttpError(403, "This demo access has expired");
  }
};

export const getUserSession = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      department: true,
      status: true,
      isDemo: true,
      demoExpiresAt: true,
      createdAt: true,
      company: {
        select: {
          id: true,
          companyName: true
        }
      }
    }
  });

  if (!user) {
    throw new HttpError(404, "User not found");
  }

  assertAccountIsAccessible(user);

  return buildAuthResponse(user);
};

export const loginUser = async (input: LoginInput) => {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
    select: {
      id: true,
      email: true,
      fullName: true,
      passwordHash: true,
      role: true,
      department: true,
      status: true,
      isDemo: true,
      demoExpiresAt: true,
      createdAt: true,
      company: {
        select: {
          id: true,
          companyName: true
        }
      }
    }
  });

  if (!user) {
    throw new HttpError(401, "Invalid email or password");
  }

  assertAccountIsAccessible(user);

  const isValid = await verifyPassword(input.password, user.passwordHash);

  if (!isValid) {
    throw new HttpError(401, "Invalid email or password");
  }

  return buildAuthResponse(user);
};

export const getCurrentUser = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      department: true,
      status: true,
      isDemo: true,
      demoExpiresAt: true,
      createdAt: true,
      company: {
        select: {
          id: true,
          companyName: true
        }
      }
    }
  });

  if (!user) {
    throw new HttpError(404, "User not found");
  }

  assertAccountIsAccessible(user);

  return toPublicUser(user);
};
