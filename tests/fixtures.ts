import { test as base, expect } from "@playwright/test";
export const test = base.extend<{ monitor: void }>({
  monitor: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (msg) => {
        if (["error", "warning"].includes(msg.type())) errors.push(msg.text());
      });
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (response) => {
        if (response.status() === 404) errors.push("404 " + response.url());
      });
      await use();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };
