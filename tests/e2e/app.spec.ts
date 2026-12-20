import { test, expect } from "@playwright/test";
import { DEFAULT_DB } from "../sample";
test.beforeEach(async ({ page }) => {
  await page.addInitScript((data) => {
    if (!localStorage.getItem("woo_inventory_storage_v1"))
      localStorage.setItem("woo_inventory_storage_v1", JSON.stringify(data));
  }, DEFAULT_DB);
});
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
test("多状态即时生效，关闭后保留，可单独移除", async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("./");
  await page.locator("[data-system]").first().click();
  await page.locator("#openFilters").click();
  for (const id of [0, 4]) {
    await page.locator(`label:has([name=filterStatus][value="${id}"])`).click();
    await expect(page.locator(`[data-code="${id}"]`)).toHaveCount(1);
  }
  await page.keyboard.press("Escape");
  await page.locator('[data-code="0"]').click();
  await expect(page.locator("[data-code]")).toHaveCount(1);
});
test("直接访问系统路由并回退", async ({ page }) => {
  await page.goto("./#/systems/sys-home");
  await expect(page.locator(".page-title")).toHaveText("家具家电");
  await page.locator('[data-page="tags"]').click();
  await expect(page).toHaveURL(/#\/tags$/);
  await page.goBack();
  await expect(page.locator(".page-title")).toHaveText("家具家电");
});
test("手机分类面板", async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto("./#/systems/sys-home");
  await page.locator("#openTree").click();
  await expect(page.locator("#categorySheet")).toBeVisible();
  await page.locator("#categorySheet [data-category-filter]").first().click();
  await expect(page.locator("#categorySheet")).toBeHidden();
});
test("新增、卡片详情、选择和刷新持久化", async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("./#/systems/sys-home");
  await page.locator('[data-category-filter="cat-furniture"]').click();
  await page.locator("#addItemBtn").click();
  await page.locator("#itemName").fill("验收椅");
  await page.locator("#saveItemBtn").click();
  await page.locator('[data-view="card"]').click();
  const card = page.locator(".item-card").filter({ hasText: "验收椅" });
  await card.locator(".item-more").click();
  await page.locator('[data-choice="detail"]').click();
  await expect(page.locator("#itemDetailBody")).toContainText("验收椅");
  await page.keyboard.press("Escape");
  await card.locator("[data-start]").click();
  await expect(page.locator("#pickedCount")).toContainText("1");
  await page.locator("#exitBatch").click();
  await page.reload();
  await expect(card).toBeVisible();
});
