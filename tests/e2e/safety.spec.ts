import { test, expect } from "@playwright/test";
import { DEFAULT_DB } from "../sample";
const key = "woo_inventory_storage_v1";
for (const blocked of [false, true]) {
  test(
    "重复关联修复" + (blocked ? "暂存失败不覆盖" : "备份并解除保护"),
    async ({ page }) => {
      const data = structuredClone(DEFAULT_DB);
      data.itemTags.push(data.itemTags[0]);
      const raw = JSON.stringify(data);
      await page.addInitScript(
        ({ raw, key, blocked }) => {
          localStorage.setItem(key, raw);
          const save = Storage.prototype.setItem;
          if (blocked)
            Storage.prototype.setItem = function (k, v) {
              if (k.startsWith("woo_backup_pending_")) throw Error("空间不足");
              save.call(this, k, v);
            };
        },
        { raw, key, blocked },
      );
      await page.goto("./#/settings");
      await page.locator("#auditDB").click();
      await page.locator(".confirm-dialog [value=ok]").click();
      if (blocked) {
        await expect(page.getByText(/备份暂存失败/).first()).toBeVisible();
        expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(
          raw,
        );
      } else {
        await expect(page.locator("#backups")).toContainText("完整性修复前");
        expect(
          JSON.parse(
            (await page.evaluate((k) => localStorage.getItem(k), key))!,
          ),
        ).toEqual(DEFAULT_DB);
        await page.locator("#auditDB").click();
        await expect(page.getByText("完整性检查通过")).toBeVisible();
      }
    },
  );
}
test("双窗口同时提交仅一个版本落盘", async ({ page, context }) => {
  await page.addInitScript(
    ({ key, data }) => localStorage.setItem(key, JSON.stringify(data)),
    { key, data: DEFAULT_DB },
  );
  const other = await context.newPage();
  for (const tab of [page, other]) {
    await tab.goto("./#/systems/sys-home");
    await tab.locator(".item-row [data-quantity]").click();
    await tab.locator("#plusQty").click();
  }
  await other.locator("#plusQty").click();
  await page.evaluate(
    (k) =>
      new Promise<void>((ready) => {
        void navigator.locks.request(
          k,
          () =>
            new Promise<void>((release) => {
              window.addEventListener("unlock", () => release(), {
                once: true,
              });
              ready();
            }),
        );
      }),
    key,
  );
  await Promise.all(
    [page, other].map((tab) => tab.locator("#saveQty").click()),
  );
  await expect
    .poll(() =>
      page.evaluate(
        async () => (await navigator.locks.query()).pending?.length,
      ),
    )
    .toBeGreaterThanOrEqual(2);
  await page.evaluate(() => window.dispatchEvent(new Event("unlock")));
  await expect
    .poll(
      async () =>
        (
          await Promise.all(
            [page, other].map((tab) =>
              tab.getByText(/库存已在其他窗口/).isVisible(),
            ),
          )
        ).filter(Boolean).length,
    )
    .toBe(1);
});
