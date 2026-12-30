import { test, expect } from "@playwright/test";
import { DEFAULT_DB } from "../sample";
test.beforeEach(async ({ page }) => {
  await page.addInitScript((data) => {
    if (!localStorage.getItem("woo_inventory_storage_v1"))
      localStorage.setItem("woo_inventory_storage_v1", JSON.stringify(data));
  }, DEFAULT_DB);
});
test.beforeEach(({ page }) => {
  page.on("pageerror", (err) => {
    throw err;
  });
});
test("手机编辑保留嵌套标签、动态属性和取消放弃后的草稿", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto("./#/systems/sys-digital");
  await page.locator("#addItemBtn").click();
  await page.locator("#itemName").fill("测试手机");
  await page.locator("#itemCategoryButton").click();
  await page.locator('[data-pick-category="cat-phone"]').click();
  await page.locator('[data-attr="attr-brand"]').fill("草稿品牌");
  await page.locator("#itemStatusButton").click();
  await page.locator('[data-choice="4"]').click();
  await expect(page.locator("#itemStatusButton")).toHaveAccessibleName(
    "物品状态，当前闲置",
  );
  await page.locator("#createTagFromItem").click();
  await page.locator("#tagTitle").fill("草稿标签");
  await page.locator("#saveTagBtn").click();
  await expect(page.locator("#itemName")).toHaveValue("测试手机");
  await expect(
    page
      .locator("#itemTagList label")
      .filter({ hasText: "草稿标签" })
      .getByRole("checkbox"),
  ).toBeChecked();
  await page.locator("#itemName").focus();
  await page.keyboard.press("Escape");
  await page.locator(".confirm-dialog [value=cancel]").click();
  await expect(page.locator('[data-attr="attr-brand"]')).toHaveValue(
    "草稿品牌",
  );
  await page.locator("#saveItemBtn").click();
  await page.locator(".item-name").filter({ hasText: "测试手机" }).click();
  for (const text of ["草稿品牌", "草稿标签", "闲置"])
    await expect(page.locator("#itemDetailBody")).toContainText(text);
  await page.locator("#detailCopyBtn").click();
  await expect(page.locator("#duplicates")).toContainText("同名记录");
  await expect(page.locator("#itemQuantity")).toHaveValue("1");
  await page.locator("#itemName").fill("另一部手机");
  await page.locator("#saveItemBtn").click();
  await expect(
    page.locator(".item-name").filter({ hasText: "另一部手机" }),
  ).toHaveCount(1);
});
test("系统管理与父子分类的新增和排序", async ({ page }) => {
  await page.goto("./");
  await page.locator("#addSystemBtn").click();
  await page.locator("#newSystem").click();
  await page.locator("#systemName").fill("旅行用品");
  await page.locator("#saveSystemBtn").click();
  const row = page.locator(".order-row").filter({ hasText: "旅行用品" });
  await row.getByRole("button", { name: /更多操作/ }).click();
  await page.getByRole("menuitem", { name: "上移" }).click();
  await expect(page.locator(".order-row").nth(4)).toContainText("旅行用品");
  await page.keyboard.press("Escape");
  await page.locator(".system-card").filter({ hasText: "旅行用品" }).click();
  await page.locator("#systemSettings").click();
  await page.getByText("管理分类", { exact: true }).click();
  await page.locator("#newCategory").click();
  await page.locator("#categoryName").fill("收纳");
  await page.locator("#saveCategoryBtn").click();
  await page.getByLabel("收纳更多操作").click();
  await page.getByRole("menuitem", { name: "新增子分类" }).click();
  await page.locator("#categoryName").fill("收纳袋");
  await page.locator("#saveCategoryBtn").click();
  await expect(page.locator(".order-row")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.locator(".page-title")).toHaveText("旅行用品");
  await page.locator("#addItemBtn").click();
  await page.locator("#itemCategoryButton").click();
  await page
    .locator(".choice-popup")
    .getByText("收纳袋", { exact: true })
    .click();
  await expect(page.locator("#itemCategoryButton")).toContainText(
    "收纳 / 收纳袋",
  );
});
test("快捷数量、部分归档、合并恢复", async ({ page }) => {
  await page.goto("./#/systems/sys-home");
  await page.locator(".item-row [data-quantity]").click();
  await page.locator("#plusQty").click();
  await page.locator("#saveQty").click();
  await page.locator(".item-row .item-more").click();
  await page.locator("[data-choice=archive]").click();
  await page.locator("#archiveQty").fill("1");
  await page.locator("#saveArchive").click();
  await page.locator("[data-page=archive]").click();
  await page.locator("#recordAll").check();
  await page.locator("#recordRestore").click();
  await page.locator(".confirm-dialog [value=ok]").click();
  await expect(page.locator("#confirmMessage")).toContainText("来源物品");
  await page.locator(".confirm-dialog [value=ok]").click();
  await expect(page.locator("#recordCount")).toContainText("0 条");
  await page.locator("[data-system=sys-home]").click();
  await expect(page.locator(".item-row")).toHaveCount(1);
  await expect(page.locator(".item-row [data-quantity]")).toContainText("2");
});
test("移动物品切换目标系统后清空分类，支持新建与确认", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("./#/systems/sys-home");
  await page.locator('[data-view="card"]').click();
  await page.locator(".card-select [role=checkbox]").first().click();
  await page.locator('[data-batch="categoryId"]').click();
  await page.locator("#moveCategoryButton").click();
  await page.locator('[data-pick-category="cat-furniture"]').click();
  await page.locator("#moveSystemButton").click();
  await page.locator('[data-choice="sys-digital"]').click();
  await expect(page.locator("#moveCategoryButton")).toHaveText("未分类");
  await page.locator("#moveAddCategory").click();
  await page.locator("#categoryName").fill("新分类");
  await page.locator("#saveCategoryBtn").click();
  await expect(page.locator("#moveCategoryButton")).toHaveText("新分类");
  await page.locator("#saveBatch").click();
  await expect(page.locator("#confirmMessage")).toContainText("新分类");
  await page.locator(".confirm-dialog [value=ok]").click();
  await expect(page.locator("#saveBatch")).toHaveCount(0);
  await page.goto("./#/systems/sys-digital");
  await expect(page.getByText("客厅沙发", { exact: true })).toBeVisible();
});
test("字段标题旁新增按钮与同行控件对齐，多选属性可增删", async ({ page }) => {
  await page.addInitScript(
    (data) =>
      localStorage.setItem("woo_inventory_storage_v1", JSON.stringify(data)),
    {
      ...DEFAULT_DB,
      attributeDefinitions: [
        {
          ...DEFAULT_DB.attributeDefinitions[0],
          dataType: "MULTI_SELECT",
          options: ["选项一", "选项二"],
        },
      ],
    },
  );
  await page.goto("./#/systems/sys-home");
  await page.locator("#addItemBtn").click();
  const sys = await page.locator("#itemSystemButton").boundingBox();
  const cat = await page.locator("#itemCategoryButton").boundingBox();
  expect(cat?.y).toEqual(sys?.y);
  for (const id of ["itemAddCategory", "createTagFromItem"]) {
    expect(
      await page
        .locator("#" + id)
        .evaluate(
          (el) =>
            el.getBoundingClientRect().left -
            el.previousElementSibling!.getBoundingClientRect().right,
        ),
    ).toBeLessThanOrEqual(6);
  }
  await page.getByPlaceholder("搜索或选择").click();
  await page.getByRole("option", { name: "选项一" }).click();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "移除选项一" }).locator("svg.lucide-x"),
  ).toBeVisible();
  await page.getByRole("button", { name: "移除选项一" }).click();
  await expect(page.getByRole("button", { name: "移除选项一" })).toHaveCount(0);
});

for (const width of [375, 1440])
  test("表单和筛选控件等高 " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.goto("./#/systems/sys-home");
    const check = async (selector: string, count: number) => {
      const rows = page.locator(selector);
      await expect(rows).toHaveCount(count);
      await expect(rows.first()).toBeVisible();
      expect(
        await rows.evaluateAll((els) =>
          els.map((el) => el.getBoundingClientRect().height),
        ),
      ).toEqual(Array(count).fill(width === 375 ? 44 : 36));
    };
    await page.locator("#openFilters").click();
    await check("#inventoryFilters .view-toggle", 3);
    await page.keyboard.press("Escape");
    await page.locator("#addItemBtn").click();
    await check(
      "#itemName,#itemSystemButton,#itemCategoryButton,#itemStatusButton,#itemQuantity",
      5,
    );
  });

test("表单选择使用键盘关闭后恢复焦点并保留草稿", async ({ page }) => {
  await page.goto("./#/systems/sys-home");
  await page.locator("#addItemBtn").click();
  await page.locator("#itemName").fill("保留草稿");
  for (const id of [
    "itemSystemButton",
    "itemCategoryButton",
    "itemStatusButton",
  ]) {
    const trigger = page.locator("#" + id);
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(".choice-popup")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
    await expect(page.locator("#itemName")).toHaveValue("保留草稿");
  }
});
