const path = require("node:path");
const { spawnSync } = require("node:child_process");

const backendRoot = __dirname ? path.resolve(__dirname, "..") : process.cwd();
const prismaExecutable = require.resolve("prisma/build/index.js", {
  paths: [backendRoot]
});
const args = process.argv.slice(2);

if (process.env.ENV !== "production") {
  if (process.env.DATABASE_URL === "file:./prisma/dev.db") {
    process.env.DATABASE_URL = "file:./dev.db";
  }

  process.env.DATABASE_URL ||= "file:./dev.db";
  process.env.ENV ||= "development";
}

const result = spawnSync(process.execPath, [prismaExecutable, ...args], {
  cwd: backendRoot,
  stdio: "inherit",
  env: process.env
});

if (typeof result.status === "number") {
  process.exit(result.status);
}

process.exit(1);
