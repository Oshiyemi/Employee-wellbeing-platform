import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Role } from "@prisma/client";
import { z } from "zod";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { hashPassword, verifyPassword } from "../utils/password";

type SeedRole = "admin" | "employee";
export type SeedMode = "ensure" | "regenerate";
type PasswordSource = "env" | "file" | "generated";

const projectRoot = path.resolve(__dirname, "../../..");
export const DEV_LOGIN_CREDENTIALS_FILE_PATH = path.join(projectRoot, "dev-login-credentials.txt");

const optionalTrimmedString = z.preprocess(
  (value) => {
    if (typeof value !== "string") {
      return value;
    }

    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  },
  z.string().min(1).optional()
);

const optionalEmail = optionalTrimmedString.pipe(z.string().email().optional());
const optionalPassword = optionalTrimmedString.pipe(z.string().min(8).optional());
const optionalName = optionalTrimmedString.pipe(z.string().min(2).optional());

const seedEnvSchema = z.object({
  ADMIN_EMAIL: optionalEmail,
  ADMIN_PASSWORD: optionalPassword,
  ADMIN_FULL_NAME: optionalName,
  EMPLOYEE_EMAIL: optionalEmail,
  EMPLOYEE_PASSWORD: optionalPassword,
  EMPLOYEE_FULL_NAME: optionalName
});

type SeedEnv = z.infer<typeof seedEnvSchema>;

type StoredCredentials = Partial<
  Record<
    SeedRole,
    {
      email: string;
      password: string;
    }
  >
>;

type SeedTarget = {
  role: SeedRole;
  prismaRole: Role;
  email: string;
  password: string;
  fullName: string;
  passwordSource: PasswordSource;
};

export type SeedAccountResult = {
  role: SeedRole;
  email: string;
  fullName: string;
  status: "created" | "existing" | "updated";
  password: string;
};

const seedDefinitions = [
  {
    role: "admin" as const,
    prismaRole: Role.ADMIN,
    emailKey: "ADMIN_EMAIL" as const,
    passwordKey: "ADMIN_PASSWORD" as const,
    fullNameKey: "ADMIN_FULL_NAME" as const,
    defaultEmail: "admin@local.test",
    defaultFullName: "Development Admin"
  },
  {
    role: "employee" as const,
    prismaRole: Role.EMPLOYEE,
    emailKey: "EMPLOYEE_EMAIL" as const,
    passwordKey: "EMPLOYEE_PASSWORD" as const,
    fullNameKey: "EMPLOYEE_FULL_NAME" as const,
    defaultEmail: "employee@local.test",
    defaultFullName: "Development Employee"
  }
];

const productionRequiredKeys: (keyof SeedEnv)[] = [
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD",
  "ADMIN_FULL_NAME",
  "EMPLOYEE_EMAIL",
  "EMPLOYEE_PASSWORD",
  "EMPLOYEE_FULL_NAME"
];

const passwordCharacters = {
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  lower: "abcdefghijkmnopqrstuvwxyz",
  digits: "23456789",
  symbols: "!@#$%^*-_=+"
};

export class SeedConfigurationError extends Error {
  constructor(public readonly missingKeys: string[]) {
    super(
      `Seed configuration is incomplete. Set the following variables in backend/.env or the process environment: ${missingKeys.join(", ")}`
    );
  }
}

export class SeedCredentialSyncError extends Error {
  constructor(role: SeedRole, email: string) {
    super(
      `Unable to confirm the password for the existing ${role} demo account (${email}). Run the development regenerate command to reset the local demo credentials.`
    );
  }
}

export class SeedAccountConflictError extends Error {
  constructor(role: SeedRole, email: string) {
    super(
      `The existing ${role} account (${email}) has a conflicting role assignment. Run the development regenerate command to repair the demo account.`
    );
  }
}

const isDevelopmentSeed = () => env.ENV === "development";

const getSeedEnv = () => {
  const parsed = seedEnvSchema.safeParse(process.env);

  if (!parsed.success) {
    const invalidKeys = parsed.error.issues.map((issue) => issue.path.join("."));
    throw new SeedConfigurationError(invalidKeys);
  }

  if (!isDevelopmentSeed()) {
    const missingKeys = productionRequiredKeys.filter((key) => !parsed.data[key]);

    if (missingKeys.length > 0) {
      throw new SeedConfigurationError(missingKeys);
    }
  }

  return parsed.data;
};

const randomIndex = (length: number) => crypto.randomInt(0, length);

const pickRandomCharacter = (characters: string) => characters[randomIndex(characters.length)];

const shuffle = (value: string) => {
  const characters = value.split("");

  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1);
    [characters[index], characters[swapIndex]] = [characters[swapIndex], characters[index]];
  }

  return characters.join("");
};

const generateStrongPassword = () => {
  const required = [
    pickRandomCharacter(passwordCharacters.upper),
    pickRandomCharacter(passwordCharacters.lower),
    pickRandomCharacter(passwordCharacters.digits),
    pickRandomCharacter(passwordCharacters.symbols)
  ];
  const allCharacters = Object.values(passwordCharacters).join("");

  while (required.length < 20) {
    required.push(pickRandomCharacter(allCharacters));
  }

  return shuffle(required.join(""));
};

const readStoredCredentials = (): StoredCredentials => {
  if (!isDevelopmentSeed() || !fs.existsSync(DEV_LOGIN_CREDENTIALS_FILE_PATH)) {
    return {};
  }

  const lines = fs.readFileSync(DEV_LOGIN_CREDENTIALS_FILE_PATH, "utf8").split(/\r?\n/);
  const stored: StoredCredentials = {};
  let currentRole: SeedRole | null = null;

  for (const line of lines) {
    const normalizedLine = line.trim();

    if (normalizedLine === "ADMIN ACCOUNT") {
      currentRole = "admin";
      stored[currentRole] = stored[currentRole] ?? { email: "", password: "" };
      continue;
    }

    if (normalizedLine === "EMPLOYEE ACCOUNT") {
      currentRole = "employee";
      stored[currentRole] = stored[currentRole] ?? { email: "", password: "" };
      continue;
    }

    if (!currentRole) {
      continue;
    }

    if (normalizedLine.startsWith("Email: ")) {
      stored[currentRole] = {
        email: normalizedLine.slice("Email: ".length).trim().toLowerCase(),
        password: stored[currentRole]?.password ?? ""
      };
      continue;
    }

    if (normalizedLine.startsWith("Password: ")) {
      stored[currentRole] = {
        email: stored[currentRole]?.email ?? "",
        password: normalizedLine.slice("Password: ".length)
      };
    }
  }

  return stored;
};

const resolvePassword = (
  mode: SeedMode,
  passwordKey: keyof SeedEnv,
  configPassword: string | undefined,
  storedPassword: string | undefined
): { password: string; source: PasswordSource } => {
  if (configPassword) {
    return {
      password: configPassword,
      source: "env"
    };
  }

  if (mode === "ensure" && storedPassword) {
    return {
      password: storedPassword,
      source: "file"
    };
  }

  if (!isDevelopmentSeed()) {
    throw new SeedConfigurationError([passwordKey]);
  }

  return {
    password: generateStrongPassword(),
    source: "generated"
  };
};

const resolveSeedTargets = (mode: SeedMode): SeedTarget[] => {
  const config = getSeedEnv();
  const stored = readStoredCredentials();

  return seedDefinitions.map((definition) => {
    const storedCredentials = stored[definition.role];
    const email =
      config[definition.emailKey]?.toLowerCase() ??
      storedCredentials?.email ??
      (isDevelopmentSeed() ? definition.defaultEmail : undefined);
    const fullName =
      config[definition.fullNameKey] ??
      (isDevelopmentSeed() ? definition.defaultFullName : undefined);
    const password = resolvePassword(
      mode,
      definition.passwordKey,
      config[definition.passwordKey],
      storedCredentials?.password
    );

    const missingKeys: string[] = [];

    if (!email) {
      missingKeys.push(definition.emailKey);
    }

    if (!fullName) {
      missingKeys.push(definition.fullNameKey);
    }

    if (missingKeys.length > 0) {
      throw new SeedConfigurationError(missingKeys);
    }

    const resolvedEmail = email as string;
    const resolvedFullName = fullName as string;

    return {
      role: definition.role,
      prismaRole: definition.prismaRole,
      email: resolvedEmail,
      fullName: resolvedFullName,
      password: password.password,
      passwordSource: password.source
    };
  });
};

const formatTimestamp = (value: Date) => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  const hours = String(value.getHours()).padStart(2, "0");
  const minutes = String(value.getMinutes()).padStart(2, "0");
  const seconds = String(value.getSeconds()).padStart(2, "0");

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

const stripTrailingSlash = (value: string) => value.replace(/\/+$/, "");

const writeDevCredentialsFile = (results: SeedAccountResult[]) => {
  if (!isDevelopmentSeed()) {
    return;
  }

  const admin = results.find((result) => result.role === "admin");
  const employee = results.find((result) => result.role === "employee");

  if (!admin || !employee) {
    return;
  }

  const frontendUrl = stripTrailingSlash(env.FRONTEND_URL);
  const backendUrl = `http://localhost:${env.PORT}`;
  const employeeLoginPageUrl = `${frontendUrl}/login`;
  const adminLoginPageUrl = `${frontendUrl}/admin-login`;

  const contents = [
    "========================================",
    "DEVELOPMENT LOGIN CREDENTIALS",
    "========================================",
    `Created: ${formatTimestamp(new Date())}`,
    "",
    "APP URLS",
    `Frontend: ${frontendUrl}`,
    `Backend: ${backendUrl}`,
    `Employee Login Page: ${employeeLoginPageUrl}`,
    `Admin Login Page: ${adminLoginPageUrl}`,
    "",
    "ADMIN ACCOUNT",
    `Email: ${admin.email}`,
    `Password: ${admin.password}`,
    "",
    "EMPLOYEE ACCOUNT",
    `Email: ${employee.email}`,
    `Password: ${employee.password}`,
    "",
    "HOW TO ACCESS ADMIN PAGE",
    "1. Start the backend server.",
    "2. Start the frontend server.",
    "3. Open the Admin Login Page URL above.",
    "4. Sign in with the ADMIN ACCOUNT above.",
    "5. You should be redirected to the admin dashboard.",
    "",
    "HOW TO ACCESS EMPLOYEE PAGE",
    "1. Start the backend server if it is not already running.",
    "2. Open the Employee Login Page URL above.",
    "3. Sign in with the EMPLOYEE ACCOUNT above.",
    "4. You should be redirected to the employee dashboard.",
    "",
    "IMPORTANT",
    "This file is for local development only.",
    "Do not commit this file to Git.",
    "========================================"
  ].join("\n");

  // Reuse this gitignored file as the local source of truth for dev-only passwords.
  fs.writeFileSync(DEV_LOGIN_CREDENTIALS_FILE_PATH, contents, "utf8");
};

const ensureExistingCredentials = async (
  target: SeedTarget,
  existing: {
    id: string;
    email: string;
    passwordHash: string;
    fullName: string;
    role: Role;
  }
) => {
  if (existing.role !== target.prismaRole) {
    throw new SeedAccountConflictError(target.role, existing.email);
  }

  const passwordMatches = await verifyPassword(target.password, existing.passwordHash);

  if (!passwordMatches) {
    throw new SeedCredentialSyncError(target.role, existing.email);
  }
};

export const seedAccounts = async (
  options: {
    mode?: SeedMode;
  } = {}
) => {
  const mode = options.mode ?? "ensure";
  const targets = resolveSeedTargets(mode);
  const results: SeedAccountResult[] = [];

  for (const target of targets) {
    const existing = await prisma.user.findUnique({
      where: { email: target.email }
    });

    if (!existing) {
      const created = await prisma.user.create({
        data: {
          email: target.email,
          passwordHash: await hashPassword(target.password),
          fullName: target.fullName,
          role: target.prismaRole
        }
      });

      results.push({
        role: target.role,
        email: created.email,
        fullName: created.fullName,
        status: "created",
        password: target.password
      });
      continue;
    }

    if (mode === "regenerate") {
      const updated = await prisma.user.update({
        where: { id: existing.id },
        data: {
          passwordHash: await hashPassword(target.password),
          fullName: target.fullName,
          role: target.prismaRole
        }
      });

      results.push({
        role: target.role,
        email: updated.email,
        fullName: updated.fullName,
        status: "updated",
        password: target.password
      });
      continue;
    }

    await ensureExistingCredentials(target, existing);

    results.push({
      role: target.role,
      email: existing.email,
      fullName: existing.fullName,
      status: "existing",
      password: target.password
    });
  }

  writeDevCredentialsFile(results);

  return results;
};
