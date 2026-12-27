import { test, expect } from "./fixtures";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
test.use({
  hasTouch: true,
  launchOptions: {
    executablePath: existsSync("/usr/bin/chromium")
      ? "/usr/bin/chromium"
      : undefined,
  },
});
test.describe("tablet with no WebGL", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
        value: function (type: string, ...args: unknown[]) {
          return type.includes("webgl")
            ? null
            : Reflect.apply(original, this, [type, ...args]);
        },
      });
    });
    await page.goto("/");
    await expect(page.locator(".still")).toContainText("2D");
  });
  test("optics, standards, protocol, ANOVA and JSON", async ({ page }) => {
    await page.getByLabel("Assay preset").selectOption("classic");
    await page.getByTitle("Instrument settings").tap();
    await page.getByText("Subtract sample blank").tap();
    await expect(
      page.getByRole("heading", { name: "Absorbance 0.5079 AU" }),
    ).toBeVisible();
    await page.getByText("Lab noise").tap();
    await page.getByLabel("Close").tap();
    await page.getByRole("navigation").getByText("Data Analysis").tap();
    await expect(page.getByText("Six product standards")).toBeVisible();
    await expect(page.locator(".katex")).toHaveCount(3);
    await page.getByRole("button", { name: "Protocol", exact: true }).tap();
    await page.getByText("Run protocol").tap();
    await expect(page.locator("table").first().locator("tbody tr")).toHaveCount(
      24,
    );
    await expect(page.locator(".stats")).toContainText("F(7, 16)");
    const file = page.waitForEvent("download");
    await page.getByText("JSON").tap();
    const data = JSON.parse(await readFile(await (await file).path(), "utf8"));
    expect(data).toHaveLength(24);
    expect(data[23].enzyme).toBe(0);
    expect(data[23].product).toBe(0);
  });
  test("structural notes without WebGL, malformed storage and stable optical noise", async ({
    page,
  }) => {
    await page.evaluate(() => localStorage.setItem("enzylab.rows.1", "{}"));
    await page.reload();
    await page.getByTitle("Instrument settings").tap();
    await page.getByText("Baseline drift").tap();
    await expect(page.getByRole("dialog")).toContainText(
      "Matched blank subtraction cancels",
    );
    await page.getByText("Lab noise").tap();
    await page.getByLabel("Close").tap();
    const od = await page.getByTestId("od").innerText();
    await page.getByRole("slider", { name: "pH" }).press("ArrowRight");
    await page.getByRole("slider", { name: "Temperature" }).press("ArrowRight");
    expect(await page.getByTestId("od").innerText()).toBe(od);
    await page.getByText("Record Data").tap();
    const nav = page.getByRole("navigation");
    await nav.getByText("Notebook").tap();
    await expect(
      page.getByRole("columnheader", { name: "[S] mM", exact: true }),
    ).toBeVisible();
    await nav.getByText("3D Molecules").tap();
    await expect(page.locator(".source-state")).toHaveText("WebGL unavailable");
    await page.getByText("-OH", { exact: true }).tap();
    await expect(page.locator(".molecule-info")).toContainText(
      "hydrogen bonds",
    );
    await page.getByText("View 2ZSH").tap();
    await expect(page.locator(".molecule-info")).toContainText("Arabidopsis");
    expect(
      await page.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .some((r) =>
            /assets\/(3dmol|three-core|three-renderer)-/.test(r.name),
          ),
      ),
    ).toBe(false);
  });
  test("Thai and narrow layout", async ({ page }) => {
    await page.getByLabel("Language").selectOption("th");
    await expect(page.locator("h1")).toHaveText("จลนศาสตร์เอนไซม์");
    for (const width of [820, 1024, 390]) {
      await page.setViewportSize({ width, height: 930 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
    await page.getByText("บันทึกข้อมูล").tap();
    await page.getByRole("navigation").getByText("สมุดบันทึก").tap();
    await expect(page.locator("tbody")).toContainText("บันทึกเอง");
  });
});
