import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    baseURL: "http://localhost:4180",
    launchOptions: process.env.CHROMIUM_BIN
      ? { executablePath: process.env.CHROMIUM_BIN }
      : {},
  },
  webServer: [
    {
      command: "npm run dev:client -- --port 4180 --strictPort --bypass-lock",
      url: "http://localhost:4180",
      timeout: 30_000,
    },
    {
      command: "npm run db:setup && npm run dev:server",
      url: "http://localhost:27568/health",
      timeout: 60_000,
      env: {
        PORT: "27568",
        DATABASE_URL: "file:./prisma/playwright.db",
        CLIENT_ORIGIN: "http://localhost:4180",
        MODERATOR_EMAILS: "whisperwood-review@example.com",
      },
    },
  ],
});
