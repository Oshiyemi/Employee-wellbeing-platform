import assert from "node:assert/strict";
import fs from "node:fs";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { after, before, test } from "node:test";

const backendRoot = path.resolve(__dirname, "../../..");
const sourceDatabasePath = path.join(backendRoot, "prisma", "dev.db");
const testDatabasePath = path.join(backendRoot, "prisma", "test.db");

process.env.ENV = "test";
process.env.DATABASE_URL = "file:./test.db";
process.env.JWT_SECRET = "test-only-jwt-secret-123456";
process.env.FRONTEND_URL = "http://localhost:5173,http://localhost:5174";
process.env.ADMIN_EMAIL = "admin@test.local";
process.env.ADMIN_PASSWORD = "TestAdmin123!";
process.env.ADMIN_FULL_NAME = "Test Thrive HQ Admin";
process.env.EMPLOYEE_EMAIL = "employee@test.local";
process.env.EMPLOYEE_PASSWORD = "TestEmployee123!";
process.env.EMPLOYEE_FULL_NAME = "Test Thrive HQ Employee";

type SeededAccounts = Awaited<
  ReturnType<typeof import("../../services/seed.service").seedAccounts>
>;

let server: Server;
let baseUrl = "";
let seededAccounts: SeededAccounts = [];
let disconnectPrisma: (() => Promise<void>) | undefined;

const getAccount = (role: "admin" | "employee") => {
  const account = seededAccounts.find((item) => item.role === role);

  if (!account) {
    throw new Error(`Missing seeded ${role} account`);
  }

  return account;
};

const login = async (role: "admin" | "employee") => {
  const account = getAccount(role);
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      email: account.email,
      password: account.password
    })
  });

  const payload = await response.json();
  return { response, payload };
};

before(async () => {
  if (!fs.existsSync(sourceDatabasePath)) {
    throw new Error(`Missing source database at ${sourceDatabasePath}`);
  }

  [testDatabasePath, `${testDatabasePath}-journal`].forEach((filePath) => {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  });
  fs.copyFileSync(sourceDatabasePath, testDatabasePath);

  const [{ app }, { prisma }, { seedAccounts }] = await Promise.all([
    import("../../app"),
    import("../../config/prisma"),
    import("../../services/seed.service")
  ]);

  seededAccounts = await seedAccounts({ mode: "regenerate" });
  disconnectPrisma = () => prisma.$disconnect();

  server = await new Promise<Server>((resolve) => {
    const listeningServer = app.listen(0, "127.0.0.1", () => resolve(listeningServer));
  });

  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }

  if (disconnectPrisma) {
    await disconnectPrisma();
  }

  [testDatabasePath, `${testDatabasePath}-journal`].forEach((filePath) => {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  });
});

test("seeded admin and employee accounts can authenticate", async () => {
  const adminLogin = await login("admin");
  const employeeLogin = await login("employee");

  assert.equal(adminLogin.response.status, 200);
  assert.equal(adminLogin.payload.user.role, "admin");
  assert.ok(adminLogin.payload.token);

  assert.equal(employeeLogin.response.status, 200);
  assert.equal(employeeLogin.payload.user.role, "employee");
  assert.ok(employeeLogin.payload.token);
});

test("role protections isolate admin and employee routes", async () => {
  const adminLogin = await login("admin");
  const employeeLogin = await login("employee");

  const [adminOverview, adminOnEmployeeRoute, employeeDashboard, employeeOnAdminRoute] =
    await Promise.all([
      fetch(`${baseUrl}/api/admin/overview`, {
        headers: {
          Authorization: `Bearer ${adminLogin.payload.token}`
        }
      }),
      fetch(`${baseUrl}/api/employee/dashboard`, {
        headers: {
          Authorization: `Bearer ${adminLogin.payload.token}`
        }
      }),
      fetch(`${baseUrl}/api/employee/dashboard`, {
        headers: {
          Authorization: `Bearer ${employeeLogin.payload.token}`
        }
      }),
      fetch(`${baseUrl}/api/admin/overview`, {
        headers: {
          Authorization: `Bearer ${employeeLogin.payload.token}`
        }
      })
    ]);

  assert.equal(adminOverview.status, 200);
  assert.equal(employeeDashboard.status, 200);
  assert.equal(adminOnEmployeeRoute.status, 403);
  assert.equal(employeeOnAdminRoute.status, 403);
});

test("guest admin and guest employee demo access can authenticate and stay role-isolated", async () => {
  const demoAccess = async (role: "admin" | "employee") => {
    const response = await fetch(`${baseUrl}/api/demo/access`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        role,
        deviceHash: "1234567890abcdef1234567890abcdef",
        browserToken: "abcdef1234567890abcdef1234567890"
      })
    });

    const payload = await response.json();
    return { response, payload };
  };

  const [guestAdmin, guestEmployee] = await Promise.all([
    demoAccess("admin"),
    demoAccess("employee")
  ]);

  assert.equal(guestAdmin.response.status, 200);
  assert.equal(guestAdmin.payload.user.role, "admin");
  assert.ok(guestAdmin.payload.demo?.companyId);

  assert.equal(guestEmployee.response.status, 200);
  assert.equal(guestEmployee.payload.user.role, "employee");
  assert.equal(guestEmployee.payload.demo?.companyId, guestAdmin.payload.demo?.companyId);

  const [
    guestAdminOverview,
    guestEmployeeDashboard,
    guestAdminOnEmployeeRoute,
    guestEmployeeOnAdminRoute
  ] = await Promise.all([
    fetch(`${baseUrl}/api/admin/overview`, {
      headers: {
        Authorization: `Bearer ${guestAdmin.payload.token}`
      }
    }),
    fetch(`${baseUrl}/api/employee/dashboard`, {
      headers: {
        Authorization: `Bearer ${guestEmployee.payload.token}`
      }
    }),
    fetch(`${baseUrl}/api/employee/dashboard`, {
      headers: {
        Authorization: `Bearer ${guestAdmin.payload.token}`
      }
    }),
    fetch(`${baseUrl}/api/admin/overview`, {
      headers: {
        Authorization: `Bearer ${guestEmployee.payload.token}`
      }
    })
  ]);

  assert.equal(guestAdminOverview.status, 200);
  assert.equal(guestEmployeeDashboard.status, 200);
  assert.equal(guestAdminOnEmployeeRoute.status, 403);
  assert.equal(guestEmployeeOnAdminRoute.status, 403);
});
