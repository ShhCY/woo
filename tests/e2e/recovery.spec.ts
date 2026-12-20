import { test, expect } from "@playwright/test";
test("首次打开库存为空", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator(".stat-value").first()).toHaveText("0");
  await expect(page.locator(".system-card")).toHaveCount(0);
});
test("损坏库存保护原文并提供恢复入口", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("woo_inventory_storage_v1", "broken"),
  );
  await page.goto("./");
  await expect(page.locator("#settingsExportBtn")).toBeVisible();
  await expect(page.getByText("库存需要恢复")).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("woo_inventory_storage_v1")),
  ).toBe("broken");
});
