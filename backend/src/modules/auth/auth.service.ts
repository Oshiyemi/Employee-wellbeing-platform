import { Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { HttpError } from "../../utils/http-error";
import { signToken } from "../../utils/jwt";
import { hashPassword, verifyPassword } from "../../utils/password";
import { toAppRole, toPublicUser } from "../users/user.mapper";
import type { LoginInput, RegisterInput } from "./auth.schemas";

const buildAuthResponse = (user: {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}) => ({
  token: signToken({
    sub: user.id,
    email: user.email,
    role: toAppRole(user.role)
  }),
  user: toPublicUser(user)
});

export const registerUser = async (input: RegisterInput) => {
  const existing = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() }
  });

  if (existing) {
    throw new HttpError(409, "An account already exists for that email");
  }

  const user = await prisma.user.create({
    data: {
      email: input.email.toLowerCase(),
      passwordHash: await hashPassword(input.password),
      fullName: input.fullName.trim(),
      role: Role.EMPLOYEE
    }
  });

  return buildAuthResponse(user);
};

export const loginUser = async (input: LoginInput) => {
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() }
  });

  if (!user) {
    throw new HttpError(401, "Invalid email or password");
  }

  const isValid = await verifyPassword(input.password, user.passwordHash);

  if (!isValid) {
    throw new HttpError(401, "Invalid email or password");
  }

  return buildAuthResponse(user);
};

export const getCurrentUser = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user) {
    throw new HttpError(404, "User not found");
  }

  return toPublicUser(user);
};
