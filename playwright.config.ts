import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
export default defineConfig({
  testDir: "tests",
  timeout: 60000,
  workers: 1,
  expect: { timeout: 12000 },
  use: {
    baseURL: "http://127.0.0.1:4173",
    launchOptions: {
      executablePath: existsSync("/usr/bin/chromium")
        ? "/usr/bin/chromium"
        : undefined,
      args: ["--enable-unsafe-swiftshader"],
    },
    viewport: { width: 1366, height: 840 },
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
  },
});
