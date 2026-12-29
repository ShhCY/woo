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
test("空字符串保留原文", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("woo_inventory_storage_v1", ""),
  );
  await page.goto("./");
  await expect(page.getByText("库存需要恢复")).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("woo_inventory_storage_v1")),
  ).toBe("");
});
test("首次新增连续创建系统分类和物品", async ({ page }) => {
  await page.goto("./");
  await page.locator("#homeAddBtn").click();
  await page.locator("#systemName").fill("旅行");
  await page.locator("#saveSystemBtn").click();
  await page.locator("#itemAddCategory").click();
  await page.locator("#categoryName").fill("背包");
  await page.locator("#saveCategoryBtn").click();
  await page.locator("#itemName").fill("登山包");
  await page.locator("#saveItemBtn").click();
  await expect(page.locator(".item-name")).toHaveText("登山包");
});
