import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { DEFAULT_DB } from "../sample";

test.describe.configure({ timeout: 60_000 });
const key = "woo_inventory_storage_v1";
async function seed(page: Page) {
  await page.addInitScript(
    ({ key, data }) => {
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify(data));
    },
    { key, data: DEFAULT_DB },
  );
}

test("主要页面及新增表单通过自动化 WCAG A/AA 检查", async ({ page }) => {
  // Contrast is measured on the stable, visible state, not a transient fade-in frame.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(page);
  const violations: unknown[] = [];
  const check = async (label: string) => {
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    violations.push(
      ...result.violations.map(({ id, nodes }) => ({
        label,
        id,
        nodes: nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      })),
    );
  };
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.goto("./");
  await expect(page.locator(".system-card").first()).toBeVisible();
  await check("总览");
  await page.goto("./#/systems/sys-home");
  await expect(page.locator(".item-row").first()).toBeVisible();
  await check("系统");
  await page.setViewportSize({ width: 390, height: 820 });
  await page.locator("#addItemBtn").click();
  await expect(page.locator("#itemName")).toBeVisible();
  await expect(page.locator(".modal-backdrop")).toHaveCSS("opacity", "1");
  await expect(page.locator(".modal")).toHaveCSS("opacity", "1");
  await check("新增表单");
  expect(violations).toEqual([]);
});

test("导入取消不写入，同一文件可再次导入", async ({ page }) => {
  await page.goto("./#/settings");
  await expect(page.locator("#settingsImportBtn")).toBeVisible();
  const file = {
    name: "fixture.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(DEFAULT_DB)),
  };
  const input = page.locator("#importFile");
  const before = await page.evaluate((key) => localStorage.getItem(key), key);
  await input.setInputFiles(file);
  await expect(page.locator(".confirm-dialog")).toBeVisible();
  await page.locator(".confirm-dialog [value=cancel]").click();
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(
    before,
  );
  await expect(input).toHaveValue("");
  await input.setInputFiles(file);
  await page.locator(".confirm-dialog [value=ok]").click();
  await expect(page.locator(".page-title")).toHaveText("总览");
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).items.length,
      key,
    ),
  ).toBe(DEFAULT_DB.items.length);
});

test("多窗口写入冲突不会覆盖另一窗口库存", async ({ page, context }) => {
  await seed(page);
  await page.goto("./#/systems/sys-home");
  const other = await context.newPage();
  await other.goto("./#/systems/sys-home");
  await expect(other.locator(".item-row [data-quantity]")).toHaveText("× 1");
  await page.locator(".item-row [data-quantity]").click();
  await page.locator("#plusQty").click();
  await page.locator("#saveQty").click();
  await expect(page.locator(".item-row [data-quantity]")).toHaveText("× 2");
  await other.locator(".item-row [data-quantity]").click();
  await other.locator("#plusQty").click();
  await other.locator("#plusQty").click();
  await other.locator("#saveQty").click();
  await expect(
    other.getByText("库存已在其他窗口更新，请刷新后重试。"),
  ).toBeVisible();
  await other.reload();
  await expect(other.locator(".item-row [data-quantity]")).toHaveText("× 2");
});

test("更新脚本不可用时旧版本仍然可离线打开", async ({ page, context }) => {
  await seed(page);
  await page.goto("./#/systems/sys-home");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  const previous = await page.evaluate(
    async () => (await navigator.serviceWorker.ready).active?.scriptURL,
  );
  await page.evaluate(async () => {
    try {
      await navigator.serviceWorker.register("./missing-worker.js", {
        scope: "./",
        updateViaCache: "none",
      });
    } catch {
      return;
    }
    throw Error("应拒绝无效的 worker");
  });
  expect(
    await page.evaluate(
      async () => (await navigator.serviceWorker.ready).active?.scriptURL,
    ),
  ).toBe(previous);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".item-row").first()).toBeVisible();
});

test("千条物品列表、卡片、筛选及全选回归", async ({ page }, info) => {
  test.setTimeout(90_000);
  const fixture = structuredClone(DEFAULT_DB);
  const base = fixture.items.find((item) => item.systemId === "sys-home")!;
  fixture.items = Array.from({ length: 1000 }, (_, i) => ({
    ...base,
    id: "benchmark-" + i,
    name: "测试物品 " + i,
  }));
  fixture.itemTags = [];
  fixture.itemAttributes = [];
  await page.addInitScript(
    ({ key, fixture }) => localStorage.setItem(key, JSON.stringify(fixture)),
    { key, fixture },
  );
  const start = Date.now();
  await page.goto("./#/systems/sys-home");
  await expect(page.locator(".item-row")).toHaveCount(1000, {
    timeout: 40_000,
  });
  const listMs = Date.now() - start;
  const cardStart = Date.now();
  await page.locator('[data-view="card"]').click();
  await expect(page.locator(".item-card")).toHaveCount(1000, {
    timeout: 40_000,
  });
  const cardMs = Date.now() - cardStart;
  await page.locator("#keywordInput").fill("测试物品 999");
  await expect(page.locator(".item-card")).toHaveCount(1);
  await page.locator("#keywordInput").fill("");
  await expect(page.locator(".item-card")).toHaveCount(1000, {
    timeout: 40_000,
  });
  await page.locator(".item-card [data-start]").first().click();
  await page.locator("#pickAll").click();
  await expect(page.locator("#pickedCount")).toHaveText("已选 1000 项");
  info.annotations.push({
    type: "render-ms",
    description: JSON.stringify({ list: listMs, cards: cardMs }),
  });
});

test("系统工具栏保留手机和桌面布局基线", async ({ page, browserName }) => {
  await seed(page);
  await page.goto("./#/systems/sys-home");
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 820 });
    const tools = page.locator(".inventory-tools");
    await expect(tools).toBeVisible();
    const box = (await tools.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    if (browserName === "chromium")
      await expect(tools).toHaveScreenshot("tools-" + width + ".png", {
        animations: "disabled",
        maxDiffPixelRatio: 0.025,
        stylePath: "tests/e2e/quality-layout.css",
      });
  }
});
test("设置菜单与分类树保留布局基线", async ({ page, browserName }) => {
  await seed(page);
  await page.setViewportSize({ width: 1280, height: 840 });
  await page.goto("./#/systems/sys-home");
  const tree = page.locator("#treeDock");
  await tree.getByText("树状", { exact: true }).click();
  const parent = tree.locator('[role="treeitem"]').first();
  await parent.focus();
  await page.keyboard.press("ArrowRight");
  await expect(parent).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(parent).toHaveAttribute("aria-expanded", "false");
  const options = {
    animations: "disabled" as const,
    maxDiffPixelRatio: 0.02,
    stylePath: "tests/e2e/quality-layout.css",
  };
  if (browserName === "chromium")
    await expect(tree.locator(".category-tree-list")).toHaveScreenshot(
      "tree.png",
      options,
    );
  await page.locator("#appSettings").click();
  const menu = page.locator(".settings-menu");
  await expect(menu).toBeVisible();
  if (browserName === "chromium")
    await expect(menu).toHaveScreenshot("settings-menu.png", options);
  await page.keyboard.press("Escape");
  await expect(page.locator("#appSettings")).toBeFocused();
});
test.describe("窄屏触控", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 740 } });
  test("超长分类、标签及展开热区不挤出面板", async ({ page }) => {
    await page.addInitScript((data) => {
      data.categories.find((x) => x.id === "cat-furniture")!.name =
        "Furniture家具".repeat(18);
      data.tagDefinitions[0].name = "Tag标签".repeat(32);
      localStorage.setItem("woo_inventory_storage_v1", JSON.stringify(data));
    }, DEFAULT_DB);
    await page.goto("./#/systems/sys-home");
    await page.locator("#openTree").tap();
    const sheet = page.locator("#categorySheet");
    await sheet.getByText("树状", { exact: true }).tap();
    const arrow = sheet.locator("button.category-tree-toggle").first();
    await arrow.scrollIntoViewIfNeeded();
    const bounds = (await arrow.boundingBox())!;
    await page.touchscreen.tap(bounds.x - 6, bounds.y + bounds.height / 2);
    await expect(arrow).toHaveAttribute("aria-expanded", "true");
    expect(
      await sheet.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
    await sheet.locator(".tree-all").tap();
    await page.locator("#openFilters").tap();
    const filters = page.locator("#inventoryFilters");
    await expect(filters).toBeVisible();
    expect(
      await filters.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
  });
});

test.describe("触屏检查", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 780 } });
  test("主要页面在窄屏无横溢且符合 axe 自动检查", async ({ page }) => {
    test.setTimeout(120000);
    await seed(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const route of [
      "search",
      "tags",
      "attributes",
      "archive",
      "trash",
      "settings",
      "sync",
      "systems/sys-home",
    ]) {
      await page.goto("./#/" + route);
      await expect(page.locator(".page-title")).toBeVisible();
      if (route === "search")
        await page.locator("#globalSearch").fill("MacBook");
      if (route === "search" || route.startsWith("systems")) {
        await expect(
          page.locator("input[type=search], #keywordInput").first(),
        ).toHaveCSS("font-size", "16px");
        const quick = page.locator("button.quick");
        await expect(quick.first()).toBeVisible();
        expect(
          await quick.evaluateAll((nodes) =>
            nodes.every((e) => e.clientWidth >= 44 && e.clientHeight >= 44),
          ),
        ).toBe(true);
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        route,
      ).toBe(true);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(
        result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        route,
      ).toEqual([]);
    }
  });
  test("平板跨断点切换导航与分类，保留关键词和表单草稿", async ({ page }) => {
    await seed(page);
    await page.goto("./#/systems/sys-home");
    await page.locator("#keywordInput").fill("沙发");
    for (const width of [390, 768, 820, 1023, 1024, 1440, 820]) {
      await page.setViewportSize({ width, height: 850 });
      await expect(page.locator("#keywordInput")).toHaveValue("沙发");
      await expect(
        page.locator(".fold:visible,#mobileMenuBtn:visible"),
      ).toHaveCount(1);
      await expect(page.locator("#openTree")).toBeVisible({
        visible: width !== 1440,
      });
      await expect(page.locator("#treeDock")).toBeVisible({
        visible: width === 1440,
      });
      await expect(page.locator("#addItemBtn")).toHaveCSS("height", "44px");
    }
    await page.locator("#addItemBtn").tap();
    await page.locator("#itemName").fill("横竖屏草稿");
    for (const width of [1180, 820, 390]) {
      await page.setViewportSize({ width, height: 760 });
      await expect(page.locator("#itemName")).toHaveValue("横竖屏草稿");
    }
  });
});
test("备份库不可用时保留暂存，重新打开后恢复且不重复", async ({ page }) => {
  await seed(page);
  await page.goto("./#/");
  await expect(page.locator("#addSystemBtn")).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(IDBFactory.prototype, "open", {
      value() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  await page.locator('[data-page="settings"]').click();
  await expect(page.getByText("备份不可用", { exact: false })).toBeVisible();
  await page.locator("#manualBackup").click();
  const count = () =>
    page.evaluate(
      () =>
        Object.keys(localStorage).filter((k) =>
          k.startsWith("woo_backup_pending_"),
        ).length,
    );
  await expect.poll(count).toBe(1);
  await page.reload();
  await expect(page.locator("#backups .management-row")).toHaveCount(1);
  await expect.poll(count).toBe(0);
  await page.reload();
  await expect(page.locator("#backups .management-row")).toHaveCount(1);
});
test("批量重试暂存备份按类型去重和限量，已有手动副本不丢失", async ({
  page,
}) => {
  await seed(page);
  await page.goto("./#/settings");
  await expect(page.locator("#backups")).toContainText("暂无备份");
  await page.evaluate((data) => {
    for (const kind of ["daily", "safety", "manual"]) {
      for (let i = 0; i < 12; i++) {
        const id = kind + i;
        const raw = JSON.stringify({ ...data, seq: kind === "manual" ? 0 : i });
        localStorage.setItem(
          "woo_backup_pending_" + id,
          JSON.stringify({ id, time: 1000 + i, raw, kind, reason: kind }),
        );
      }
    }
  }, DEFAULT_DB);
  await page.evaluate(() => {
    for (const kind of ["daily", "safety"]) {
      const last = JSON.parse(
        localStorage.getItem("woo_backup_pending_" + kind + "11")!,
      );
      localStorage.setItem(
        "woo_backup_pending_" + kind + "duplicate",
        JSON.stringify({ ...last, id: kind + "duplicate", time: 1012 }),
      );
    }
  });
  await page.reload();
  const rows = page.locator("#backups .management-row");
  await expect(rows).toHaveCount(24);
  for (const [kind, total] of [
    ["manual", 12],
    ["daily", 7],
    ["safety", 5],
  ] as const) {
    await expect(rows.filter({ hasText: kind })).toHaveCount(total);
    const newest = page.locator(
      '[data-id="' + kind + '11"],[data-id="' + kind + 'duplicate"]',
    );
    await expect(rows.filter({ has: newest })).toHaveCount(1);
    await expect(
      rows.filter({
        has: page.locator('[data-id="' + kind + (12 - total) + '"]'),
      }),
    ).toHaveCount(1);
  }
});
test("归档与回收站共享工具栏布局基线", async ({ page, browserName }) => {
  await seed(page);
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 780 });
    for (const route of ["archive", "trash"]) {
      await page.goto("./#/" + route);
      await expect(page.locator(".page-title")).toHaveText(
        route === "trash" ? "回收站" : "归档",
      );
      const row = page.locator(".record-toolbar");
      await expect(row).toBeVisible();
      if (browserName === "chromium")
        await expect(row).toHaveScreenshot("records-" + width + ".png", {
          animations: "disabled",
          stylePath: "tests/e2e/quality-layout.css",
          maxDiffPixelRatio: 0.015,
        });
    }
  }
});

for (const [width, height] of [
  [390, 44],
  [1280, 36],
]) {
  test("状态和标签与同步控件使用统一尺寸 " + width, async ({ page }) => {
    await seed(page);
    await page.setViewportSize({ width, height: 840 });
    await page.goto("./#/systems/sys-home");
    await page.locator("#openFilters").click();
    const chips = page.locator("#inventoryFilters label.choice-chip");
    await expect(chips.first()).toBeVisible();
    expect(await chips.count()).toBeGreaterThan(5);
    for (const chip of await chips.all())
      expect((await chip.boundingBox())!.height).toBeGreaterThanOrEqual(height);
    await page.locator("#inventoryFilters button[type=submit]").click();
    await expect(chips.first()).toBeHidden();
    await page.goto("./#/sync");
    const fields = page.locator(".sync-field input");
    await expect(fields.first()).toBeVisible();
    for (const field of await fields.all())
      await expect(field).toHaveCSS("height", height + "px");
  });
}
