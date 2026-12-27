# EnzyLab development guide

Read ARCHITECTURE.md for equations, units, state ownership and model limits before changing behavior.
Keep physical calculations in src/science and experimental statistics in src/analysis. Use strict TypeScript.
Update model documentation and add numeric regression tests with any model change. Keep both Thai and English usable by keyboard and touch, including the no-WebGL path.
Use npm ci, npm run typecheck, npm test, npm run build and npm run e2e. Playwright uses system Chromium when available.
