import { test, expect } from "@playwright/test";
test("导航、库存和离线启动", async ({ page, context }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("./");
  await expect(page.locator("#homeAddBtn")).toBeVisible();
  await page.locator("[data-system]").first().click();
  await expect(page.locator("#appContent")).toContainText("家具家电");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("#appContent")).toContainText("家具家电");
});
test("窄屏导航与搜索", async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("./");
  for (const width of [320, 390, 430, 768, 820, 1023, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page.locator(".stats .stat-card")).toHaveCount(4);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 390, height: 820 });
  await page.locator("#mobileMenuBtn").click();
  await page.locator('[data-page="search"]').click();
  await page.locator("#globalSearch").fill("测试");
  await expect(page.locator(".page-title")).toHaveText("搜索");
});
