-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyName" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "department" TEXT,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "demoExpiresAt" DATETIME,
    "createdById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "User_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "User_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WellbeingEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "moodLevel" INTEGER NOT NULL,
    "stressLevel" INTEGER NOT NULL,
    "workloadLevel" INTEGER NOT NULL,
    "sleepHours" REAL NOT NULL,
    "workLifeBalanceRating" INTEGER NOT NULL,
    "jobSatisfaction" INTEGER NOT NULL,
    "supportNeeded" BOOLEAN NOT NULL,
    "notes" TEXT,
    "wellbeingScore" INTEGER NOT NULL,
    "burnoutRisk" TEXT NOT NULL,
    "recommendation" TEXT NOT NULL,
    "experimentalEmotionSummary" TEXT,
    "experimentalSignalStatus" TEXT,
    "experimentalMediaType" TEXT,
    "experimentalMediaPath" TEXT,
    "processedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WellbeingEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "WellbeingEntry_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "readStatus" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Notification_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" TEXT,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BackgroundJob" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "payload" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "availableAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" DATETIME,
    "lastError" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BackgroundJob_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AnalyticsSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "totalEmployees" INTEGER NOT NULL DEFAULT 0,
    "totalCheckIns" INTEGER NOT NULL DEFAULT 0,
    "averageWellbeingScore" INTEGER NOT NULL DEFAULT 0,
    "highRiskEmployees" INTEGER NOT NULL DEFAULT 0,
    "stressTrend" TEXT NOT NULL DEFAULT '[]',
    "moodDistribution" TEXT NOT NULL DEFAULT '{}',
    "burnoutRiskDistribution" TEXT NOT NULL DEFAULT '{}',
    "recentCheckIns" TEXT NOT NULL DEFAULT '[]',
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AnalyticsSnapshot_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DemoAccess" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "guestAdminUserId" TEXT NOT NULL,
    "guestEmployeeId" TEXT NOT NULL,
    "deviceHash" TEXT NOT NULL,
    "browserToken" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DemoAccess_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DemoAccess_guestAdminUserId_fkey" FOREIGN KEY ("guestAdminUserId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DemoAccess_guestEmployeeId_fkey" FOREIGN KEY ("guestEmployeeId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_companyId_role_status_idx" ON "User"("companyId", "role", "status");

-- CreateIndex
CREATE INDEX "User_companyId_department_idx" ON "User"("companyId", "department");

-- CreateIndex
CREATE INDEX "WellbeingEntry_userId_createdAt_idx" ON "WellbeingEntry"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "WellbeingEntry_companyId_createdAt_idx" ON "WellbeingEntry"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "WellbeingEntry_companyId_burnoutRisk_createdAt_idx" ON "WellbeingEntry"("companyId", "burnoutRisk", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_userId_readStatus_createdAt_idx" ON "Notification"("userId", "readStatus", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_companyId_createdAt_idx" ON "Notification"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_companyId_timestamp_idx" ON "AuditLog"("companyId", "timestamp");

-- CreateIndex
CREATE INDEX "AuditLog_actorUserId_timestamp_idx" ON "AuditLog"("actorUserId", "timestamp");

-- CreateIndex
CREATE INDEX "BackgroundJob_status_availableAt_idx" ON "BackgroundJob"("status", "availableAt");

-- CreateIndex
CREATE INDEX "BackgroundJob_companyId_status_idx" ON "BackgroundJob"("companyId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AnalyticsSnapshot_companyId_key" ON "AnalyticsSnapshot"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "DemoAccess_guestAdminUserId_key" ON "DemoAccess"("guestAdminUserId");

-- CreateIndex
CREATE UNIQUE INDEX "DemoAccess_guestEmployeeId_key" ON "DemoAccess"("guestEmployeeId");

-- CreateIndex
CREATE INDEX "DemoAccess_deviceHash_expiresAt_idx" ON "DemoAccess"("deviceHash", "expiresAt");

-- CreateIndex
CREATE INDEX "DemoAccess_browserToken_expiresAt_idx" ON "DemoAccess"("browserToken", "expiresAt");

-- CreateIndex
CREATE INDEX "DemoAccess_ipAddress_expiresAt_idx" ON "DemoAccess"("ipAddress", "expiresAt");
