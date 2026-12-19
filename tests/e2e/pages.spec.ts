import { test, expect } from "@playwright/test";
test.beforeEach(({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
});
test("标签与属性独立保存，导航切换不串页", async ({ page }) => {
  await page.goto("./#/tags");
  await page.locator("#addTagBtn").click();
  await page.locator("#tagName").fill("旅行 <A>");
  await page.locator("#saveTagBtn").click();
  await expect(page.locator(".management-list")).toContainText("旅行 <A>");
  await page.locator('[data-page="attributes"]').click();
  await page.locator("#addAttributeBtn").click();
  await page.locator("#attrName").fill("收纳位置");
  await page.locator("#saveAttributeBtn").click();
  await expect(page.locator(".management-list")).toContainText("收纳位置");
  await page.locator('[data-page="tags"]').click();
  await expect(page.locator(".management-list")).not.toContainText("收纳位置");
});
test("归档删除恢复到原分区", async ({ page }) => {
  await page.goto("./#/systems/sys-home");
  await page
    .locator(".item-row")
    .filter({ hasText: "客厅沙发" })
    .locator(".item-more")
    .click();
  await page.locator('[data-choice="archive"]').click();
  await page.locator("#saveArchive").click();
  await page.locator('[data-page="archive"]').click();
  await expect(page.locator("#recordRows")).toContainText("客厅沙发");
  await page.locator("#recordAll").check();
  await page.locator("#recordDelete").click();
  await page.locator('.confirm-dialog [value="ok"]').click();
  await expect(page.locator("#recordRows")).not.toContainText("客厅沙发");
  await page.locator('[data-page="trash"]').click();
  await page.locator("[data-record]").first().check();
  await page.locator("#recordRestore").click();
  await page.locator('.confirm-dialog [value="ok"]').click();
  await expect(page.locator("#recordCount")).toContainText("0 条物品记录");
  await page.locator('[data-page="archive"]').click();
  await expect(page.locator("#recordRows")).toContainText("客厅沙发");
});
test("本地快照和取消恢复", async ({ page }) => {
  await page.goto("./#/settings");
  await page.locator("#manualBackup").click();
  await expect(page.locator("#backups")).toContainText("手动备份");
  await page
    .locator("#backups")
    .getByRole("button", { name: "恢复" })
    .first()
    .click();
  await page.locator('.confirm-dialog [value="cancel"]').click();
  await expect(page.locator("#backups")).toContainText("手动备份");
});
test("模拟同步配置，编辑命名空间后锁定上传下载", async ({ page }) => {
  const calls: string[] = [];
  await page.route("https://example.invalid/**", async (route) => {
    const req = route.request();
    if (req.method() === "GET")
      calls.push(new URL(req.url()).searchParams.get("data_namespace") || "");
    await route.fulfill({
      json: [],
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
      },
    });
  });
  await page.goto("./#/sync");
  await page.locator("#supabaseUrl").fill("https://example.invalid");
  await page.locator("#supabaseKey").fill("sb_publishable_fixture");
  await page.locator("#saveSupabaseConfigBtn").click();
  await expect(page.locator("#syncBadge")).toHaveText("已连接");
  await page.locator("#supabaseNamespace").fill("home");
  await expect(page.locator("#uploadSupabaseBtn")).toBeDisabled();
  await expect(page.locator("#downloadSupabaseBtn")).toBeDisabled();
  await page.locator("#saveSupabaseConfigBtn").click();
  await page.locator("#checkSupabaseBtn").click();
  await expect(page.locator("#supabaseSyncStatus")).toContainText("云端尚无");
  expect(calls).toEqual(["eq.default", "eq.home", "eq.home"]);
});
test("关于弹层关闭后可通过快捷键搜索", async ({ page }) => {
  await page.goto("./");
  await page.locator("#aboutWoo").click();
  await expect(page.locator("#installApp")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".about-dialog")).toHaveCount(0);
  await page.keyboard.press("Control+k");
  await expect(page.locator("#globalSearch")).toBeFocused();
  await page.locator("#globalSearch").fill("MacBook");
  await expect(page.locator(".recent-row")).toHaveCount(1);
});
