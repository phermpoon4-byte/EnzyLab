import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
// Worker subprocesses set FORCE_COLOR. Avoid passing contradictory color flags.
delete process.env.NO_COLOR;
export default defineConfig({
  testDir: "tests",
  timeout: 250000,
  workers: 1,
  expect: { timeout: 45000 },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    {
      name: "mobile",
      use: {
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
  use: {
    baseURL: "http://127.0.0.1:4173",
    launchOptions: {
      executablePath: existsSync("/usr/bin/chromium")
        ? "/usr/bin/chromium"
        : undefined,
      // ANGLE compositing keeps the WebGL drawing buffer GPU-side in headless Chromium.
      args: [
        "--enable-unsafe-swiftshader",
        "--enable-gpu",
        "--use-angle=swiftshader",
        "--disable-gpu-rasterization",
      ],
    },

    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
  },
});
