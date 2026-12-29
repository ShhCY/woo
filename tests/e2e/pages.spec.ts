import { test, expect } from "@playwright/test";
import { DEFAULT_DB } from "../sample";
test.beforeEach(async ({ page }) => {
  await page.addInitScript((data) => {
    if (!localStorage.getItem("woo_inventory_storage_v1"))
      localStorage.setItem("woo_inventory_storage_v1", JSON.stringify(data));
  }, DEFAULT_DB);
});
test.beforeEach(({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
});
test("标签与属性独立保存，导航切换不串页", async ({ page }) => {
  await page.goto("./#/tags");
  await page.locator("#addTagBtn").click();
  await page.locator("#tagTitle").fill("旅行 <A>");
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
  await expect(page.locator("#supabaseNamespace")).toBeHidden();
  await page.locator("#syncBadge").click();
  await page.locator("#supabaseNamespace").fill("home");
  await expect(page.locator("#uploadSupabaseBtn")).toBeDisabled();
  await expect(page.locator("#downloadSupabaseBtn")).toBeDisabled();
  await page.locator("#saveSupabaseConfigBtn").click();
  await page.locator("#checkSupabaseBtn").click();
  await expect(page.locator("#supabaseSyncStatus")).toHaveText(
    "云端为空，可上传本机数据。",
  );
  expect(calls).toEqual(["eq.default", "eq.home", "eq.home"]);
});
test("关于弹层关闭后可通过快捷键搜索", async ({ page }) => {
  await page.goto("./");
  await page.locator("#appSettings").click();
  await page.locator("#aboutWoo").click();
  await expect(page.locator(".about-dialog")).toBeVisible();
  await expect(page.locator(".about-dialog")).toContainText("ShhCY");
  await expect(page.locator(".about-dialog button")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator(".about-dialog")).toHaveCount(0);
  await page.keyboard.press("Control+k");
  await expect(page.locator("#globalSearch")).toBeFocused();
  await page.locator("#globalSearch").fill("MacBook");
  await expect(page.locator(".recent-row")).toHaveCount(1);
});
test("手机列表独立横滚，卡片选择后按批量归档", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("./#/systems/sys-digital");
  const scroll = page.locator(".item-table-scroll");
  await expect(scroll.locator(".item-row").first().locator("td")).toHaveCount(
    7,
  );
  expect(
    await scroll.evaluate((el) => {
      el.scrollLeft = 160;
      return el.scrollLeft;
    }),
  ).toBeGreaterThan(0);
  expect(
    await page
      .locator(".main")
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
  await page.locator('[data-view="card"]').click();
  await page.locator(".card-select [role=checkbox]").first().click();
  await page.locator('[data-batch="archive"]').click();
  await expect(
    page.getByText("归档物品 · 已选 1 项", { exact: true }),
  ).toBeVisible();
});
test("仅使用 Woo 库存与云表", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("wuji_inventory_storage_v1", "untouched"),
  );
  await page.goto("./#/sync");
  await page.getByRole("button", { name: /初始化数据库/ }).click();
  await expect(page.locator("#sqlText")).toBeVisible();
  await expect(page.locator("#sqlText")).toContainText("woo_inventory_data");
  await expect(page.locator("#sqlText")).not.toContainText("wuji");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("wuji_inventory_storage_v1"),
    ),
  ).toBe("untouched");
});
test("窄屏页头及搜索条件不换行", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  for (const route of [
    "",
    "systems/sys-home",
    "tags",
    "attributes",
    "search",
  ]) {
    await page.goto("./#/" + route);
    await expect(page.locator(".page-title")).toBeVisible();
    await expect
      .poll(() =>
        page.locator(".page-header").evaluate((el) => {
          const mid = (node: Element) => {
            const r = node.getBoundingClientRect();
            return r.y + r.height / 2;
          };
          return Math.max(
            ...Array.from(
              el.querySelectorAll(
                ".page-title,#mobileMenuBtn,.actions > button,summary",
              ),
            )
              .filter((n) => n.getBoundingClientRect().width)
              .map((n) => Math.abs(mid(n) - mid(el))),
          );
        }),
      )
      .toBeLessThan(4);
  }
  await expect(page.locator("#globalSearch")).toBeVisible();
  expect(
    await page.locator(".global-search").evaluate((el) => {
      const a = el.querySelector("input")!.getBoundingClientRect(),
        b = el.querySelector("label")!.getBoundingClientRect();
      return (
        b.left >= a.right &&
        b.top >= a.top &&
        b.bottom <= a.bottom &&
        b.right <= innerWidth
      );
    }),
  ).toBeTruthy();
});

test("总览与系统统计共用排版，窄屏详情操作分组", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto("./");
  const stats = () =>
    page
      .locator(".stats .stat-card")
      .first()
      .evaluate((el) => {
        const n = el.querySelector(".stat-value")!,
          label = el.querySelector(".stat-label")!;
        const s = getComputedStyle(n);
        return [
          n.getBoundingClientRect().bottom <= label.getBoundingClientRect().top,
          s.fontSize,
          s.fontWeight,
          s.color,
        ];
      });
  const home = await stats();
  expect(home[0]).toBe(true);
  await page.locator('[data-open-system="sys-home"]').click();
  await expect(page.locator("#addItemBtn")).toBeVisible();
  expect(await stats()).toEqual(home);
  await page.locator(".item-row .item-name").first().click();
  await expect(page.locator("#detailItemName")).toBeVisible();
  expect(
    await page
      .locator(".detail-item-main")
      .evaluate(
        (el) =>
          el.children[0].getBoundingClientRect().right <=
          el.children[1].getBoundingClientRect().left,
      ),
  ).toBeTruthy();
  expect(
    await page
      .locator("#detailDeleteBtn")
      .evaluate(
        (el) =>
          el.getBoundingClientRect().right + 12 <
          document.querySelector("#detailCopyBtn")!.getBoundingClientRect()
            .left,
      ),
  ).toBeTruthy();
});
test("搜索页归档开关与结果工具栏", async ({ page }) => {
  await page.goto("./#/search");
  await page.locator("#globalSearch").fill("沙发");
  await expect(page.locator(".result-header .item-sort")).toBeVisible();
  await expect(page.locator("#backToOverview")).toHaveCount(0);
  await page.locator("#searchArchives").click();
  await expect(page.locator("#searchArchives")).toHaveAttribute(
    "aria-checked",
    "true",
  );
});
test("折叠时隐藏 Logo，待办直接下钻和返回", async ({ page }) => {
  await page.goto("./");
  await page.getByLabel("收起导航").click();
  await expect(page.locator(".brand-logo")).toBeHidden();
  await page.getByLabel("展开导航").click();
  await expect(page.locator(".brand-logo")).toBeVisible();
  await page.locator('.detail-grid [data-stat="1"]').click();
  await page.locator(".recent-name").first().click();
  await expect(page.locator("#detailItemName")).toHaveText("洗衣液");
  await page.keyboard.press("Escape");

  await expect(page.locator(".recent-name")).toHaveText("洗衣液");
  await page.goBack();
  await expect(page.locator(".todo-title")).toBeVisible();
});
test("分类路径筛选与移动排序", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("./#/systems/sys-digital");
  await page.locator(".category-path").first().click();
  await expect(page.locator(".item-row")).toHaveCount(1);
  await page.locator(".cat-chip").click();
  await expect(page.locator(".item-row")).toHaveCount(2);
  await page.locator(".item-sort").click();
  const sheet = page.locator(".sort-sheet");
  await sheet.getByText("物品名称").click();
  await sheet.getByText("升序").click();
  await sheet.getByText("完成").click();
  await expect(page.locator(".item-sort")).toHaveAttribute(
    "aria-label",
    "物品排序，名称 · 升序",
  );
  await page.locator('[data-view="card"]').click();
  await page.locator(".category-path").first().click();
  await expect(page.locator(".item-card")).toHaveCount(1);
});
test("三种宽度检查卡片边界与页面横向溢出", async ({ page }, info) => {
  await page.goto("./#/systems/sys-digital");
  await page.locator('[data-view="card"]').click();
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    await expect(page.locator(".item-card")).toHaveCount(2);
    expect(
      await page
        .locator(".main")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    expect(
      await page
        .locator(".item-card")
        .first()
        .evaluate((el) => el.getBoundingClientRect().right <= innerWidth),
    ).toBe(true);
    await info.attach("系统页-" + width, {
      body: await page.screenshot(),
      contentType: "image/png",
    });
  }
});
test("离线注册失败仍可读取库存", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator.serviceWorker, "register", {
      value: async () => {
        throw Error("offline");
      },
    }),
  );
  await page.goto("./#/settings");
  await expect(page.locator("#storageOffline")).toContainText("注册失败");
  await expect(page.locator("#settingsExportBtn")).toBeEnabled();
});
test("页头与侧栏只显示一个导航入口，待办复用统计字体", async ({ page }) => {
  await page.goto("./");
  for (const width of [1440, 1024, 1023, 820, 390, 320, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page.locator("#mobileMenuBtn")).toHaveCount(
      width < 1024 ? 1 : 0,
    );
    await expect(
      page.locator(".fold:visible,#mobileMenuBtn:visible"),
    ).toHaveCount(1);
    for (const field of ["stat-label", "stat-value"]) {
      const fonts = await page
        .locator(".stat-card ." + field)
        .evaluateAll((nodes) =>
          nodes.map((el) => {
            const s = getComputedStyle(el);
            return [s.fontFamily, s.fontSize, s.fontWeight].join("/");
          }),
        );
      expect(fonts).toHaveLength(7);
      expect(new Set(fonts).size).toBe(1);
    }
  }
});
test("小屏阻止删除时分行展示关联数，保留原库存", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await page.goto("./#/systems/sys-home");
  await page.locator("#systemSettings").click();
  await page.getByRole("menuitem", { name: "删除系统" }).click();
  const d = page.getByRole("alertdialog", { name: "暂时无法删除系统" });
  await expect(d).toBeVisible();
  await expect(d.locator("dt")).toHaveText(["物品记录", "分类"]);
  await expect(d.locator("dd")).toHaveText(["1", "3"]);
  expect(
    await d.evaluate(
      (el) =>
        el.scrollWidth <= el.clientWidth &&
        el.getBoundingClientRect().right <= innerWidth,
    ),
  ).toBeTruthy();
  await d.getByRole("button", { name: "知道了" }).click();
  await expect(d).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".page-title")).toHaveText("家具家电");
});
test("子分类路径展开与返回时草稿保护", async ({ page }) => {
  await page.goto("./");
  await page.locator('[data-open-system="sys-home"]').click();
  await page.locator(".category-path").first().click();
  await expect(
    page.locator("#treeDock [data-category-filter][aria-pressed=true]"),
  ).toContainText("沙发");
  await page.locator("#addItemBtn").click();
  await page.locator("#itemName").fill("草稿");
  await page.goBack();
  await expect(page.locator("#confirmMessage")).toContainText("放弃");
  await page.locator(".confirm-dialog [value=cancel]").click();
  await expect(page.locator("#itemName")).toHaveValue("草稿");
  await expect(page).toHaveURL(/systems\/sys-home$/);
});
test("折叠导航偏好与移动列表操作列", async ({ page }) => {
  await page.goto("./#/systems/sys-digital");
  await page.locator(".fold").click();
  await page.reload();
  await expect(page.locator(".brand-logo")).toBeHidden();
  await page.setViewportSize({ width: 375, height: 812 });
  const table = page.locator(".item-table-scroll");
  const cell = page.locator(".item-row td:last-child").first();
  await expect(cell).toHaveCSS("position", "sticky");
  await expect(cell).toHaveCSS("width", "56px");
  await expect(cell.locator(".item-more")).toHaveCSS("width", "44px");
  const x = (await cell.boundingBox())!.x;
  await table.evaluate((el) => (el.scrollLeft = el.scrollWidth));
  await expect
    .poll(async () => (await cell.boundingBox())!.x)
    .toBeCloseTo(x, 0);
  await page.locator("#openFilters").click();
  await expect(page.locator("#inventoryFilters")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#inventoryFilters")).toBeHidden();
});
test("侧栏固定栏、零占位及同级分类对齐", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 480 });
  await page.goto("./#/systems/sys-home");
  const button = page.locator(".sidebar-head .fold");
  await expect(button).toBeVisible();
  const before = await button.boundingBox();
  const settings = page.locator("#appSettings");
  const start = await settings.boundingBox();
  expect(
    await page.locator(".sidebar-scroll").evaluate((el) => {
      el.scrollTop = 500;
      return el.scrollTop;
    }),
  ).toBeGreaterThan(0);
  expect(await button.boundingBox()).toEqual(before);
  expect(await settings.boundingBox()).toEqual(start);
  await button.click();
  await expect(page.locator("#sidebar")).toBeHidden();
  expect((await page.locator(".main").boundingBox())?.x).toBe(0);
  await page.locator("#mobileMenuBtn").click();
  await expect(button).toBeVisible();
  const dock = page.locator("#treeDock");
  await dock.getByText("树状", { exact: true }).click();
  await expect(
    dock.locator('[data-toggle-category="cat-furniture"]'),
  ).toBeVisible();
  const left = async (id: string) =>
    (await dock
      .locator('[data-category-filter="' + id + '"] .category-tree-label')
      .boundingBox())!.x;
  expect(await left("cat-furniture")).toBe(await left("cat-appliance"));
  const all = dock.locator('[data-category-filter=""]');
  expect((await all.locator(".tree-all-label").boundingBox())!.x).toBe(
    await left("cat-furniture"),
  );
  expect(
    await dock
      .locator("[role=tree]")
      .evaluate((el) => [
        getComputedStyle(el).margin,
        getComputedStyle(el).padding,
      ]),
  ).toEqual(["0px", "0px"]);
  await expect(all).toHaveAttribute("aria-pressed", "true");
  expect(
    await all.evaluate(
      (el) =>
        getComputedStyle(el).color !== getComputedStyle(el).backgroundColor,
    ),
  ).toBe(true);
});
test("新增物品时新建分类自动选中并保留输入", async ({ page }) => {
  await page.goto("./#/systems/sys-home");
  await page.locator("#addItemBtn").click();
  await page.locator("#itemName").fill("备用灯");
  await page.locator("#itemAddCategory").click();
  await page.locator("#categoryName").fill("照明");
  await page.locator("#saveCategoryBtn").click();
  await expect(page.locator("#itemCategoryButton")).toContainText("照明");
  await expect(page.locator("#itemName")).toHaveValue("备用灯");
  await page.locator("#saveItemBtn").click();
  await expect(page.getByText("备用灯", { exact: true })).toBeVisible();
});

test("手机导航与面板共用弹层，返回优先关闭并恢复焦点", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto("./#/");
  const nav = page.locator("#mobileMenuBtn");
  await nav.click();
  await expect(page.getByRole("dialog", { name: "侧边导航栏" })).toBeVisible();
  await page.locator('[data-system="sys-home"]').click();
  await expect(page.locator(".page-title")).toHaveText("家具家电");
  await page.locator("#openFilters").click();
  await expect(page.locator("#inventoryFilters")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#inventoryFilters")).toBeHidden();
  await expect(page.locator(".page-title")).toHaveText("家具家电");
  await nav.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "侧边导航栏" })).toBeHidden();
  await expect(nav).toBeFocused();
});
for (const width of [320, 1280]) {
  test("设置操作边界、关于信息和管理分类缩进 " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto("./#/systems/sys-home");
    if (width < 1024) await page.locator("#mobileMenuBtn").click();
    const settings = page.locator("#appSettings");
    await expect(settings).toHaveAccessibleName("设置");
    await expect(settings.locator("svg")).toHaveCount(1);
    const gear = (await settings.boundingBox())!;
    const fold = (await page.locator(".sidebar-head .fold").boundingBox())!;
    expect(gear.x + gear.width).toBeLessThanOrEqual(fold.x);
    expect([gear.y, gear.width, gear.height]).toEqual([
      fold.y,
      fold.width,
      fold.height,
    ]);
    await settings.click();
    await expect(page.locator("#checkUpdate")).toBeVisible();
    await expect(page.locator(".settings-row svg")).toHaveCount(4);
    const card = (await page
      .locator(".settings-sheet, .settings-menu")
      .boundingBox())!;
    const a = (await page.locator("#checkUpdate").boundingBox())!;
    const b = (await page.locator("#installApp").boundingBox())!;
    expect(a.x).toBeGreaterThan(card.x);
    expect(b.x + b.width).toBeLessThan(card.x + card.width);
    expect(a.y + a.height).toBeLessThanOrEqual(b.y);
    expect(Math.abs(a.width - b.width)).toBeLessThan(1);
    await expect(page.locator(".settings-row")).toHaveCount(4);
    if (width < 1024) await expect(page.locator("#sidebar")).toBeHidden();
    await page.locator("#aboutWoo").click();
    await expect(page.locator(".app-version")).toHaveText(/^v\d+\.\d+\.\d+$/);
    await expect(
      page.getByRole("dialog", { name: "关于东西" }),
    ).not.toContainText("个人物品管理工具");
    await expect(page.locator(".about-card a")).toHaveAttribute(
      "href",
      "https://github.com/ShhCY/woo",
    );
    const about = (await page.locator(".about-card").boundingBox())!;
    const close = (await page.locator(".about-close").boundingBox())!;
    expect(about.x + about.width - close.x - close.width).toBeLessThan(12);
    await page.locator('.about-card [aria-label="关闭"]').click();
    await expect(
      page.locator(width < 1024 ? "#mobileMenuBtn" : "#appSettings"),
    ).toBeFocused();
    await page.locator("#systemSettings").click();
    await page.getByText("管理分类", { exact: true }).click();
    const left = async (id: string) =>
      (await page
        .locator(
          '.order-row:has([data-toggle-category="' +
            id +
            '"]) .category-tree-label',
        )
        .boundingBox())!.x;
    const parent = await left("cat-furniture");
    expect(await left("cat-appliance")).toBe(parent);
    expect(await left("cat-sofa")).toBe(parent + 14);
  });
}
test("回收站按真实时刻及名称自然排序", async ({ page }) => {
  await page.addInitScript((d) => {
    const added = ["2026-01-02T01:00:00+08:00", "2026-01-01T20:00:00Z"].map(
      (deletedAt, i) => ({
        ...d.items[0],
        id: "sort" + i,
        name: i ? "物品10" : "物品2",
        deletedAt,
      }),
    );
    localStorage.setItem(
      "woo_inventory_storage_v1",
      JSON.stringify({ ...d, items: [...d.items, ...added] }),
    );
  }, DEFAULT_DB);
  await page.goto("./#/trash");
  await expect(page.locator(".record-name").first()).toContainText("物品10");
  await page.locator("#recordSort").click();
  await page.getByRole("menuitemradio", { name: "名称", exact: true }).click();
  await expect(page.locator(".record-name").first()).toContainText("物品2");
});
test("手机记录筛选可单独移除，排序使用底部面板", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("./#/archive");
  await page.getByRole("button", { name: "筛选", exact: true }).click();
  await page.locator("#recordSystem").click();
  await page.getByRole("option", { name: "家具家电" }).click();
  await page.getByRole("button", { name: "移除筛选 家具家电" }).click();
  await expect(page.locator("#recordSystem")).toContainText("全部系统");
  await page.locator("#recordSort").click();
  await page.locator(".sort-sheet").getByText("名称", { exact: true }).click();
  await page.locator(".sort-sheet [data-close]").click();
  await expect(page.locator("#recordSort")).toHaveAccessibleName(/名称/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
test("管理系统仅在悬停和 Tab 聚焦时提示，打开与返回不误触发", async ({
  page,
}) => {
  await page.goto("./");
  const manage = page.getByRole("button", { name: "管理系统", exact: true });
  const tip = page.locator(".woo-tip");
  await manage.hover();
  await page.waitForTimeout(180);
  await expect(tip).toHaveCount(0);
  await expect(tip).toContainText("管理系统");
  await manage.click();
  await expect(page.locator("#newSystem")).toBeFocused();
  await page.waitForTimeout(650);
  await expect(tip).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator("#newSystem")).toHaveCount(0);
  await page.waitForTimeout(550);
  await expect(tip).toHaveCount(0);
  await page.mouse.move(2, 2);
  await manage.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(manage).toBeFocused();
  await expect(tip).toContainText("管理系统");
  await page.keyboard.press("Escape");
  await expect(tip).toHaveCount(0);
  await manage.hover();
  await expect(tip).toBeVisible();
  await page.locator(".panel-title").first().click();
  await expect(tip).toHaveCount(0);
});
test.describe("移动端选择", () => {
  test.use({ hasTouch: true });
  for (const width of [320, 390]) {
    test("全选框保持方形并可点文字 " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 760 });
      await page.goto("./#/systems/sys-digital");
      await page.locator("[data-start]").first().tap();
      const all = page.locator("#pickAll");
      await expect(all).toHaveAttribute("aria-checked", "mixed");
      const label = page.locator(".batch-bar label");
      expect((await label.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      for (const mode of ["mixed", "true", "false"]) {
        if (mode !== "mixed") await label.tap();
        await expect(all).toHaveAttribute("aria-checked", mode);
        for (const box of [all, page.locator("[data-pick]").first()]) {
          const rect = await box.boundingBox();
          expect([rect?.width, rect?.height]).toEqual([16, 16]);
        }
      }
      await page.locator("#exitBatch").tap();
      await page.locator("#systemSettings").tap();
      await page.waitForTimeout(600);
      await expect(page.locator(".woo-tip")).toHaveCount(0);
    });
  }
});

test("切换明细只保留一级历史，直达明细也能回总览", async ({ page }) => {
  await page.goto("./#/");
  for (const back of ["button", "browser"]) {
    await page.locator('[data-stat="1"]').click();
    await expect(page.locator('[data-overview="1"]')).toBeVisible();
    await page.locator('[data-stat="quantity"]').click();
    await expect(page.locator('[data-overview="quantity"]')).toBeVisible();
    await page.locator('[data-stat="4"]').click();
    await expect(
      page.locator('[data-overview="4"] .item-sort svg'),
    ).toBeVisible();
    if (back === "browser") await page.goBack();
    else await page.locator("#backToOverview").click();
    await expect(page.locator("#addSystemBtn")).toBeVisible();
  }
  await page.goto("./#/search");
  await page.goto("./#/?list=all");
  await page.locator('[data-stat="4"]').click();
  await page.locator("#backToOverview").click();
  await expect(page.locator("#addSystemBtn")).toBeVisible();
});
test("操作图标与记录工具栏尺寸一致", async ({ page }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 780 });
    await page.goto("./#/");
    const target = width === 320 ? 44 : 32;
    for (const id of ["#addSystemBtn", ".page-header .create-action"]) {
      const button = page.locator(id);
      await expect(button).toHaveCSS("width", target + "px");
      await expect(button).toHaveCSS("height", target + "px");
      await expect(button.locator("svg")).toHaveCSS("width", "20px");
      await expect(button.locator("svg > *").first()).toHaveCSS(
        "stroke-width",
        "1.75px",
      );
    }
    for (const route of ["archive", "trash"]) {
      await page.goto("./#/" + route);
      const tools = page.locator(".record-toolbar");
      await expect(tools).toBeVisible();
      expect(
        await tools.evaluate((e) =>
          Array.from(e.children, (c) => c.getBoundingClientRect().height),
        ),
      ).toEqual(Array(3).fill(width === 320 ? 44 : 36));
      expect(
        await tools.evaluate((e) => e.scrollWidth - e.clientWidth),
      ).toBeLessThanOrEqual(1);
    }
  }
});
test("PWA 普通图标保留透明角，可遮罩和 Apple 图标铺满底色", async ({
  page,
}) => {
  await page.goto("./");
  const icons = await page.evaluate(async () => {
    const m = await (await fetch("manifest.webmanifest")).json();
    return Promise.all(
      [
        ...m.icons,
        {
          src: document.querySelector<HTMLLinkElement>(
            'link[rel="apple-touch-icon"]',
          )!.href,
          purpose: "apple",
        },
      ].map(async (icon) => {
        const im = new Image();
        im.src = icon.src;
        await im.decode();
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(im, 0, 0);
        return [
          icon.purpose,
          im.width,
          im.height,
          ctx.getImageData(0, 0, 1, 1).data[3],
        ];
      }),
    );
  });
  expect(icons).toEqual([
    ["any", 192, 192, 0],
    ["any", 512, 512, 0],
    ["maskable", 512, 512, 255],
    ["apple", 180, 180, 255],
  ]);
});

test("空分类和无匹配搜索区分操作，清除搜索保留分类", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 880 });
  await page.goto("./#/systems/sys-home");
  await page
    .locator("#treeDock .node-title")
    .filter({ hasText: "家电" })
    .click();
  const empty = page.locator("#itemListRoot .empty");
  await expect(empty).toContainText("此分类暂无物品");
  await page.locator("#keywordInput").fill("无结果");
  await empty.getByText("清除搜索").click();
  await expect(empty).toContainText("此分类暂无物品");
  await empty.getByText("新增物品").click();
  await expect(page.locator("#itemForm .scope-picker").last()).toContainText(
    "家电",
  );
});
test("长文本按溢出显示统一提示，短名称无提示，日期提供完整时间", async ({
  page,
}) => {
  await page.goto("./#/systems/sys-digital");
  const name = page.locator(".item-name").first();
  await name.hover();
  await page.waitForTimeout(650);
  await expect(page.locator(".woo-tip")).toHaveCount(0);
  await page.mouse.move(0, 0);
  await name.evaluate((el) => {
    el.style.maxWidth = "18px";
  });
  await name.hover();
  await expect(page.locator(".woo-tip")).toContainText(await name.innerText());
  await page.keyboard.press("Escape");
  await expect(page.locator(".woo-tip")).toHaveCount(0);
  const time = page.locator("[data-date-tip]").first();
  await time.hover();
  await expect(page.locator(".woo-tip")).toContainText(
    (await time.getAttribute("data-date-tip"))!,
  );
  await page.mouse.move(0, 0);
  await expect(page.locator(".woo-tip")).toHaveCount(0);
});

test("手动备份重复内容独立保存，刷新可读且取消删除保留", async ({ page }) => {
  await page.goto("./#/settings");
  const rows = page.locator("#backups .management-row");
  for (const count of [1, 2]) {
    await page.locator("#manualBackup").click();
    await expect(rows).toHaveCount(count);
  }
  await page.reload();
  await expect(rows).toHaveCount(2);
  await rows.first().getByText("删除").click();
  await page.keyboard.press("Escape");
  await expect(rows).toHaveCount(2);
  await rows.first().getByText("删除").click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "删除", exact: true })
    .click();
  await expect(rows).toHaveCount(1);
  await page.reload();
  await expect(rows).toHaveCount(1);
});
test("键盘开关导航及排序菜单恢复焦点，单选项可识别", async ({ page }) => {
  await page.goto("./#/systems/sys-home");
  await page.locator(".fold").click();
  await expect(page.locator("#mobileMenuBtn")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".fold")).toBeFocused();
  const button = page.locator(".item-sort");
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitemradio", { checked: true })).toHaveCount(
    2,
  );
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
});

test("无分类系统直接录入，跨系统移动至未分类", async ({ page }) => {
  await page.goto("./#/systems/sys-other");
  await expect(page.locator("#addItemBtn")).toBeVisible();
  await expect(page.locator("#treeDock, #openTree")).toHaveCount(0);
  await page.keyboard.press("n");
  await expect(page.locator("#itemCategoryButton")).toHaveText("未分类");
  await page.locator("#itemName").fill("测试包");
  await page.keyboard.press("Control+Enter");
  await expect(page.locator(".item-name")).toHaveText("测试包");
  await page.keyboard.press("b");
  await page.keyboard.press("Control+a");
  await expect(page.locator("#pickedCount")).toHaveText("已选 1 项");
  await page.locator('[data-batch="categoryId"]').click();
  await page.locator("#moveSystemButton").click();
  await page.locator('[data-choice="sys-home"]').click();
  await page.locator("#saveBatch").click();
  await page.locator(".confirm-dialog [value=ok]").click();
  await expect(page.locator(".item-row")).toHaveCount(0);
  await page.locator("[data-system=sys-home]").click();
  const fixed = page.locator("#treeDock .tree-all");
  await expect(fixed).toHaveText(["全部物品2", "未分类1", "已分类1"]);
  await fixed.nth(1).click();
  await expect(page.locator(".item-name")).toHaveText("测试包");
  await fixed.nth(2).click();
  await expect(page.locator(".item-name")).toHaveText("客厅沙发");
  await fixed.first().click();
  await expect(page.locator(".item-row")).toHaveCount(2);
});
test("状态、标签独立排除，清除后恢复包含", async ({ page }) => {
  await page.goto("./#/systems/sys-digital");
  await expect(page.locator(".item-row")).toHaveCount(2);
  await page.keyboard.press("f");
  const filters = page.locator("#inventoryFilters");
  await filters.locator('[aria-label="标签条件"]').getByText("排除").click();
  await filters
    .locator('label:has([name="filterTag"][value="tag-work"])')
    .click();
  await expect(page.locator(".item-name")).toHaveText("iPhone");
  await filters.locator('[aria-label="状态匹配"]').getByText("排除").click();
  await filters.locator('label:has([name="filterStatus"][value="0"])').click();
  await expect(page.locator(".item-row")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.locator(".filter-chip")).toHaveText([
    "排除：使用",
    "排除：工作使用",
  ]);
  await page.locator('[data-remove-filter="all"]').click();
  await expect(page.locator(".item-row")).toHaveCount(2);
  await page.locator("#openFilters").click();
  await expect(filters.locator(".mode .active")).toHaveText(["包含", "包含"]);
});
test("单键快捷键按页面和弹窗生效，输入、关闭单键后不触发", async ({ page }) => {
  await page.goto("./#/systems/sys-home");
  await expect(page.locator("#keywordInput")).toBeVisible();
  await page.keyboard.press("/");
  await expect(page.locator("#keywordInput")).toBeFocused();
  await page.keyboard.type("n");
  await expect(page.locator("#keywordInput")).toHaveValue("n");
  await page.locator("#keywordInput").fill("");
  await page.keyboard.press("Escape");
  await page.keyboard.press("v");
  await expect(page.locator(".item-card")).toBeVisible();
  await page.keyboard.press("s");
  await expect(page.locator(".choice-popup")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator(".item-card-name").click();
  await expect(page.locator("#detailEditBtn")).toBeVisible();
  await page.keyboard.press("e");
  await expect(page.locator("#itemName")).toHaveValue("客厅沙发");
  await page.keyboard.press("Escape");
  await page.locator(".item-card-name").click();
  await expect(page.locator("#detailCopyBtn")).toBeVisible();
  await page.keyboard.press("d");
  await expect(page.locator(".modal-title")).toHaveText("复制新增");
  await page.keyboard.press("Escape");
  await expect(page.locator("#itemName")).toBeHidden();
  await page.keyboard.press("[");
  await expect(page.locator("#mobileMenuBtn")).toBeVisible();
  await page.keyboard.press("[");
  await expect(page.locator("#appSettings")).toBeVisible();
  await page.keyboard.press("?");
  await page.getByRole("switch", { name: "单键快捷键" }).click();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.locator("#addItemBtn")).toBeVisible();
  await page.keyboard.press("n");
  await expect(page.locator("#itemName")).toHaveCount(0);
  await page.locator("#appSettings").click();
  await page.getByRole("menuitem", { name: "快捷键" }).click();
  await expect(
    page.getByRole("switch", { name: "单键快捷键" }),
  ).not.toBeChecked();
});

for (const width of [375, 1280]) {
  test("分类筛选分隔线铺满、上下间距一致 " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 810 });
    await page.goto("./#/systems/sys-home");
    for (const mixed of [false, true]) {
      if (mixed) {
        await page.locator("#addItemBtn").click();
        await page.locator("#itemName").fill("未归类测试");
        await page.locator("#saveItemBtn").click();
        await expect(page.locator("#itemName")).toBeHidden();
      }
      if (width < 1024) await page.locator("#openTree").click();
      const tree = page.locator(width < 1024 ? "#categorySheet" : "#treeDock");
      await expect(tree.locator(".tree-all")).toHaveCount(mixed ? 3 : 1);
      const line = tree.locator(".category-divider");
      await expect(line).toBeVisible();
      expect(
        await line.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          const before = el.previousElementSibling!.getBoundingClientRect();
          const after = el.nextElementSibling!.getBoundingClientRect();
          return [
            rect.height,
            rect.width - before.width,
            rect.left - before.left,
            rect.top - before.bottom,
            after.top - rect.bottom,
          ];
        }),
      ).toEqual([1, 0, 0, 8, 8]);
      if (width < 1024) await page.keyboard.press("Escape");
    }
  });
}
test("设置可键盘操作，安装后禁用重复安装", async ({ page }) => {
  await page.goto("./");
  const button = page.locator("#appSettings");
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#shortcuts")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("switch", { name: "单键快捷键" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await button.click();
  await expect(page.locator("#installApp")).toHaveText("已安装");
  await expect(page.locator("#installApp")).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
});
test("手机设置打开快捷键和安装说明，不叠加导航抽屉", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("./");
  for (const action of ["#shortcuts", "#installApp"]) {
    await page.locator("#mobileMenuBtn").click();
    await page.locator("#appSettings").click();
    await page.locator(action).click();
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await expect(page.locator(".modal-title")).toHaveText(
      action === "#shortcuts" ? "快捷键" : "安装东西",
    );
    await page.keyboard.press("Escape");
    await expect(page.locator("#mobileMenuBtn")).toBeFocused();
  }
});
