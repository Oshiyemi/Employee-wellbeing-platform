const userAgent = process.env.npm_config_user_agent || "";

if (!userAgent.includes("pnpm/")) {
  console.error("");
  console.error("This repository is configured to use pnpm.");
  console.error("Run `pnpm install` instead of npm.");
  console.error("");
  process.exit(1);
}
