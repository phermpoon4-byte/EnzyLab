import { test as base, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
const test = base.extend<{ monitor: void }>({
  monitor: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      page.on("pageerror", (e) => errors.push(e.message));
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});
test("interactive WebGL bench, parameters, timer, notebook and CSV", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.getByTestId("od")).toContainText("0.428");
  const canvas = page.locator("canvas");
  const bounds = (await canvas.boundingBox())!;
  await canvas.click({
    position: { x: bounds.width * 0.44, y: bounds.height * 0.52 },
  });
  await expect(page.getByRole("dialog")).toContainText("Water Bath");
  await page.keyboard.press("Escape");
  await page.getByRole("slider", { name: "pH" }).press("ArrowRight");
  await page.getByRole("slider", { name: "Temperature" }).press("ArrowUp");
  await expect(page.getByText("38 °C")).toBeVisible();
  await expect(page.getByText("7.1", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Run Experiment" }).click();
  await expect(page.locator("time")).toHaveText(/00:0[1-9]/);
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByTestId("od")).not.toContainText("0.000");
  await page.getByText("Record Data").click();
  await page.getByRole("navigation").getByText("Notebook").click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.reload();
  await page.getByRole("navigation").getByText("Notebook").click();
  const pending = page.waitForEvent("download");
  await page.getByText("Export CSV").click();
  const file = await pending;
  const [keys, row] = (await readFile(await file.path(), "utf8")).split("\r\n");
  expect(row.split(",")[keys.split(",").indexOf("ph")]).toBe("7.1");
  expect(row.split(",")[keys.split(",").indexOf("temp")]).toBe("38");
});
test("molecules, orbit reset, inhibition and full screen", async ({ page }) => {
  await page.goto("/");
  await page
    .getByLabel("Inhibitor", { exact: true })
    .selectOption("Competitive");
  await page.getByText("Molecular View").click();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator(".legend")).toContainText("Inhibitor");
  await page.getByTitle("Full screen").click();
  await expect(page.locator(".large")).toBeVisible();
  await page.getByTitle("Reset view").click();
  await page.keyboard.press("Escape");
  await page.getByText("Lab Bench").click();
  await expect(page.locator(".large")).toHaveCount(0);
  await page.getByRole("button", { name: "Expand Michaelis–Menten" }).click();
  await expect(page.getByRole("dialog")).toContainText("4 mM");
});
test.describe("tablet with no WebGL", () => {
  test.use({ hasTouch: true, viewport: { width: 820, height: 1180 } });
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
