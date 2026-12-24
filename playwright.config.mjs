import { defineConfig } from "@playwright/test";
export default defineConfig({
  use: {
    launchOptions: process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {},
  },
  webServer: {
    command: "node apps/server/dist/index.js",
    url: "http://localhost:3187/health",
    env: {
      PORT: "3187",
      PUBLIC_ORIGIN: "http://localhost:3187",
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        "postgresql://localhost/cidadezinha_test",
    },
  },
});
