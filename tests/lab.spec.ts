import { test, expect } from "./fixtures";
import { GA3_OFFLINE_SDF } from "../src/data/ga3Sdf";
import { readFile } from "node:fs/promises";
test("interactive WebGL bench, parameters, timer, notebook and CSV", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByLabel("Assay preset").selectOption("classic");
  await expect(page.getByTestId("od")).toContainText("0.428");
  const canvas = page.locator("canvas");
  await expect(page.locator(".scene")).toHaveAttribute("aria-busy", "false");
  const bounds = (await canvas.boundingBox())!;
  await canvas.click({
    position: { x: bounds.width * 0.44, y: bounds.height * 0.52 },
  });
  await expect(page.getByRole("dialog")).toContainText("Water Bath");
  await page.keyboard.press("Escape");
  await page.getByRole("slider", { name: "pH" }).press("ArrowRight");
  await page.getByRole("slider", { name: "Temperature" }).press("ArrowUp");
  await expect(page.getByText("38 °C")).toBeVisible();
  await expect(
    page.locator(".params").getByText("7.1", { exact: true }),
  ).toBeVisible();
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
test("cereal assays, β background, Thai type, spray, growth and export", async ({
  page,
}) => {
  const fits = async () =>
    expect(
      await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll("dialog[open]"),
        ].every((e) => e.scrollWidth <= e.clientWidth + 1),
      ),
    ).toBeTruthy();
  await page.goto("/");
  const assay = page.getByLabel("Assay preset");
  await expect(assay).toHaveValue("iodine");
  await expect(
    page.getByRole("slider", { name: "pH", exact: true }),
  ).toHaveValue("5.3");
  await expect(page.locator(".readout")).toContainText("580");
  const read = async () => parseFloat(await page.getByTestId("od").innerText());
  const iodine = await read();
  await page.getByLabel("Inactivate β-amylase").uncheck();
  await expect(page.getByRole("alert")).toContainText("reducing sugars");
  expect(await read()).toBeLessThan(iodine);
  await fits();
  await page.getByTitle("Instrument settings").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Assay preset").selectOption("dns");
  await expect(dialog.getByRole("slider", { name: "Wavelength" })).toHaveValue(
    "540",
  );
  const dns = await read();
  await dialog.getByLabel("Inactivate β-amylase").uncheck();
  expect(await read()).toBeGreaterThan(dns);
  await dialog.getByLabel("GA₃ spray").selectOption("0");
  expect(await read()).toBeLessThan(dns);
  await fits();
  await dialog.getByRole("button", { name: "Close" }).click();
  await page.getByLabel("Language").selectOption("th");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("html")).toHaveAttribute("lang", "th");
  await expect(page.locator("html")).toHaveCSS("font-family", /^Sarabun/);
  expect(
    await page.evaluate(() =>
      document.fonts.check("600 16px Sarabun", "พันธุ์ข้าว"),
    ),
  ).toBe(true);
  await expect(page.getByRole("alert")).toContainText("น้ำตาลรีดิวซ์");
  await page.getByLabel("ตัวยับยั้ง", { exact: true }).selectOption("Competitive");
  await page.getByText("บันทึกข้อมูล").click();
  await page.getByRole("navigation").getByText("สมุดบันทึก").click();
  await expect(page.locator("tbody")).toContainText("แบบแข่งขัน");
  await expect(page.locator("tbody")).toContainText(
    String(new Date().getFullYear() + 543),
  );
  await expect(page.getByText("ส่งออก CSV")).toBeVisible();
  const dl = page.waitForEvent("download");
  await page.getByText("ส่งออก JSON").click();
  const row = JSON.parse(await readFile(await (await dl).path(), "utf8"))[0];
  expect(row).toMatchObject({
    assay: "dns",
    ga3: 0,
    inactivateBeta: false,
    wavelength: 540,
  });
  await fits();
  await page.getByRole("button", { name: "ชุดทดลอง", exact: true }).click();
  await dialog.getByText("คำนวณสเปรย์ GA₃", { exact: true }).click();
  await expect(dialog.locator("tbody tr")).toHaveCount(5);
  await expect(dialog.locator("tbody tr").first()).toContainText("33.68421");
  await expect(dialog.locator("tbody tr td:last-child")).toHaveText(
    Array(5).fill("0.08"),
  );
  await dialog.getByLabel("มวลเมล็ดต่อซ้ำ (g)").fill("100");
  await dialog.getByLabel("จำนวนซ้ำ").fill("2");
  await dialog.getByLabel("ความบริสุทธิ์ตามใบรับรอง (%)").fill("80");
  await expect(dialog.locator(".stocks").first()).toContainText("125 mg");
  await expect(
    dialog.locator("tbody tr").last().locator("td").nth(4),
  ).toHaveText("4");
  await dialog.getByRole("slider", { name: "เวลาที่เก็บ" }).press("Home");
  await expect(dialog.locator(".reference")).toContainText("100.0%");
  await dialog.getByText("ข้าวไรซ์เบอร์รีไทย", { exact: true }).click();
  await expect(dialog.locator(".reference")).toContainText("10 mg/L");
  await dialog.getByText("น้ำมะพร้าวอ่อน", { exact: true }).click();
  await expect(dialog.locator(".reference")).toContainText("13.09");
  await fits();
  await dialog.getByLabel("ปิด").click();
  await page.getByRole("navigation").getByText("วิเคราะห์ข้อมูล").click();
  await page.locator(".growth button").click();
  await page.getByLabel("ความเข้มข้น GA₃", { exact: true }).press("End");
  await expect(page.locator(".growth")).toContainText("0.0730");
  await expect(page.locator(".growth .recharts-line-curve")).toHaveCount(2);
  await expect(
    page.locator(".recharts-cartesian-axis-tick-value").first(),
  ).toHaveCSS("font-family", /^Sarabun/);
  await fits();
});

test("3D Molecules loads on demand, preserves pause, and displays both structures", async ({
  page,
}) => {
  let loads = 0;
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("https://pubchem.ncbi.nlm.nih.gov/**", async (route) => {
    loads++;
    await pending;
    await route.fulfill({ contentType: "text/plain", body: GA3_OFFLINE_SDF });
  });
  // A captive portal can return HTML with HTTP 200. Use the real bundled PDB in this case.
  await page.route("https://files.rcsb.org/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<html>Offline</html>" }),
  );
  const chunks: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/assets/")) chunks.push(r.url());
  });
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/");
  expect(chunks.some((url) => url.includes("/3dmol-"))).toBe(false);
  await page.getByRole("navigation").getByText("3D Molecules").click();
  await btn("Pause spin").click();
  release();
  await expect(page.locator(".source-state")).toHaveText("Live");
  await expect(page.locator(".mol-canvas canvas").first()).toBeVisible();
  expect(chunks.some((url) => url.includes("/3dmol-"))).toBe(true);
  await expect(btn("Spin")).toHaveAttribute("aria-pressed", "false");
  await btn("-COOH").click();
  await expect(page.locator(".molecule-info")).toContainText("carboxylic acid");
  await btn("-OH").click();
  await btn("γ-Lactone").click();
  await btn("Stick").click();
  await btn("VDW Surface").click();
  await expect(page.locator(".surface-note")).toHaveCount(0);
  await btn("Reset View").click();
  await btn("Dark theme").click();
  await page.getByLabel("Language").selectOption("th");
  await expect(page.locator(".source-state")).toHaveText("ออนไลน์");
  expect(loads).toBe(1);
  await page.getByLabel("ภาษา").selectOption("en");
  await page.getByText("DELLA degradation").click();
  await expect(page.locator(".cascade")).toContainText("26S");
  await btn("View 2ZSH").click();
  await expect(page.locator(".source-state")).toHaveText("Offline copy");
  await btn("Focus GA3 Pocket").click();
  await expect(page.locator(".molecule-info")).toContainText("4.5 Å");
  await btn("Reset View").click();
  await page.getByRole("navigation").getByText("Notebook").click();
});
test("GA3 Assays links heat, decay and growth controls to the models and preserves theme", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation");
  await page.getByLabel("Dark theme").click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await nav.getByText("GA3 Assays").click();
  const cards = page.locator(".simulator");
  await expect(cards).toHaveCount(3);
  const heat = page.getByLabel("Heat pretreatment");
  await expect(heat).toBeChecked();
  await expect(cards.first()).toContainText("34.0 U/g");
  await heat.uncheck();
  await expect(page.getByRole("alert")).toContainText("Native β-amylase");
  await expect(cards.first()).toContainText("154.0 U/g");
  await expect(cards.first()).toContainText("77.9%");
  await heat.check();
  await expect(cards.first()).toContainText("0.0%");
  await page.getByRole("button", { name: "40 mg/L" }).click();
  await page
    .getByRole("slider", { name: "Benchtop hold time", exact: true })
    .press("Home");
  await expect(cards.nth(1)).toContainText("3.00 mg/L");
  await expect(cards.nth(1)).toContainText("43.32 h");
  await expect(cards.nth(1)).toContainText("21.66 h");
  await page.getByLabel("Show autoclaved curve").uncheck();
  await expect(cards.nth(1).locator(".recharts-line-curve")).toHaveCount(2);
  await page
    .getByRole("slider", { name: "GA₃ dose", exact: true })
    .press("End");
  await page
    .getByRole("slider", { name: "Carrying capacity K", exact: true })
    .press("End");
  await page.getByRole("button", { name: "Growth rate dL/dt" }).click();
  await expect(cards.last()).toContainText("2.368 mm/h");
  await expect(cards.last().locator(".recharts-line-curve")).toHaveCount(2);
  await page.getByLabel("Light theme").click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.getByLabel("Language").selectOption("th");
  await expect(cards.first()).toContainText("ปรับสภาพด้วยความร้อน");
  await expect(cards.first().locator(".recharts-legend-wrapper")).toHaveCSS(
    "font-family",
    /^Sarabun/,
  );
});
