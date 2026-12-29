import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { STORAGE_KEY, DATA_VERSION } from "../src/app/config.ts";
import { DEFAULT_DB } from "./sample.ts";
import { deepClone } from "../src/app/core/model.ts";
import { validateImportedDB } from "../src/app/core/validation.ts";

// 只使用内存和测试数据，不读取用户浏览器或真实 Supabase 项目。
const storage = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  },
});
const database = await import("../src/app/core/database.ts");
const { applyBatch } = await import("../src/app/services/batch.ts");
const { saveItem, deleteItem, findDuplicates } =
  await import("../src/app/services/item.ts");
const { getItem, getItemTags, getAttributeValue } =
  await import("../src/app/core/query.ts");
const { matchesItem, sortItems } =
  await import("../src/app/services/search.ts");
const sync = await import("../src/app/services/supabase.ts");
beforeEach(() => database.replaceDB(deepClone(DEFAULT_DB)));

test("V2 数据、原有键名和导入校验", () => {
  assert.equal(STORAGE_KEY, "woo_inventory_storage_v1");
  assert.equal(DATA_VERSION, 2);
  const saved = JSON.parse(storage.get(STORAGE_KEY)!);
  assert.deepEqual(saved, DEFAULT_DB);
  validateImportedDB(saved);
  assert.throws(() => validateImportedDB({ ...saved, version: 3 }));
  assert.throws(() =>
    validateImportedDB({ ...saved, itemTags: [{ itemId: "missing" }] }),
  );
});

test("物品写入、搜索、数量排序和关联清理", () => {
  const data = {
    name: "Test",
    systemId: "sys-digital",
    categoryId: "cat-phone",
    description: "",
    quantity: 7,
    status: 0,
  };
  const item = saveItem(null, data, ["tag-work"], {
    "attr-brand": "TestBrand",
  });
  assert.equal(findDuplicates(data.systemId, null, " TEST ")[0].id, item.id);
  assert.ok(matchesItem(item, "testbrand"));
  assert.equal(sortItems(database.db.items, "quantity-desc")[0].id, item.id);
  applyBatch([item], "add", ["tag-work"]);
  assert.equal(getItemTags(item.id).length, 1);
  applyBatch([item], "quantity", 2);
  assert.equal(getItem(item.id)!.quantity, 2);
  assert.equal(getAttributeValue(item.id, "attr-brand"), "TestBrand");
  deleteItem(item.id);
  assert.ok(getItem(item.id)!.deletedAt);
  assert.equal(getItemTags(item.id).length, 1);
  assert.equal(getAttributeValue(item.id, "attr-brand"), "TestBrand");
  validateImportedDB(JSON.parse(storage.get(STORAGE_KEY)!));
});

test("批量移动遇到必填属性时整批取消，删除保留可恢复记录", () => {
  const items = database.db.items.filter((i) => i.systemId === "sys-digital");
  database.updateDB((draft) => {
    draft.attributeDefinitions.find((a) => a.id === "attr-brand")!.required =
      true;
  });
  const saved = storage.get(STORAGE_KEY);
  assert.throws(() => applyBatch(items, "categoryId", "cat-phone"), /必填属性/);
  assert.equal(storage.get(STORAGE_KEY), saved);
  applyBatch(items, "delete", []);
  assert.ok(items.every((i) => getItem(i.id)!.deletedAt));
  validateImportedDB(database.db);
});

test("写入失败时保留最后一次成功的状态", (t) => {
  const saved = storage.get(STORAGE_KEY);
  t.mock.method(localStorage, "setItem", () => {
    throw Error("quota");
  });
  assert.throws(() => deleteItem("item-1"), /quota/);
  assert.equal(JSON.stringify(database.db), saved);
});

test("云端同步基线按项目和命名空间隔离，更新时附带旧时间戳", async (t) => {
  const config = {
    url: "https://example.invalid",
    key: "sb_publishable_test",
    data_namespace: "个人 & 工作",
  };
  sync.saveSupabaseConfig(config);
  sync.saveSupabaseSyncMeta({ updatedAt: "previous" });
  sync.saveSupabaseConfig({ ...config, data_namespace: "default" });
  assert.deepEqual(sync.getSupabaseSyncMeta(), {});
  sync.saveSupabaseConfig(config);
  assert.equal(sync.getSupabaseSyncMeta().updatedAt, "previous");
  t.mock.method(
    globalThis,
    "fetch",
    async (url: URL, options: { cache: string; body: string }) => {
      assert.equal(url.pathname, "/rest/v1/woo_inventory_data");
      assert.equal(url.searchParams.get("data_namespace"), "eq.个人 & 工作");
      assert.equal(url.searchParams.get("updated_at"), "eq.previous");
      assert.equal(options.cache, "no-store");
      assert.deepEqual(JSON.parse(options.body), { data: database.db });
      return Response.json([]);
    },
  );
  await assert.rejects(
    sync.inventoryRequest(config, "PATCH", "previous"),
    /云端版本已变化/,
  );
});

test("远端时间戳与上次同步不符时在写入前中止", () => {
  const config = { url: "https://example.invalid", data_namespace: "独立测试" };
  sync.saveSupabaseConfig(config);
  sync.saveSupabaseSyncMeta({ updatedAt: "old" });
  assert.throws(
    () => sync.checkUpload(config, { exists: true, updatedAt: "changed" }),
    /已阻止/,
  );
  assert.equal(
    sync.checkUpload(config, { exists: true, updatedAt: "old" }).updatedAt,
    "old",
  );
});

test("部分归档保留数量、关联；回收站恢复原位置；确认后合并", async () => {
  const { archive, changeRecords, mergeTarget } =
    await import("../src/app/services/records.ts");
  const { itemCount } = await import("../src/app/services/statistics.ts");
  const i = saveItem(
    null,
    {
      name: "测试",
      systemId: "sys-digital",
      categoryId: "cat-phone",
      description: "",
      quantity: 5,
      status: 0,
    },
    ["tag-work"],
    { "attr-brand": "A" },
  );
  const count = itemCount();
  archive(
    [i.id],
    { archivedAt: "2020-01-01", archiveReason: "赠送", archiveNote: "" },
    2,
  );
  const archived = database.db.items.find((x) => x.sourceItemId === i.id);
  assert.ok(archived);
  assert.equal(itemCount(), count);
  assert.equal(getItem(i.id)!.quantity, 3);
  assert.equal(getItemTags(archived.id).length, 1);
  assert.equal(getAttributeValue(archived.id, "attr-brand"), "A");
  const ids = new Set([archived.id]);
  changeRecords(ids, "archive", "delete");
  changeRecords(ids, "trash", "restore");
  assert.equal(getItem(archived.id)!.archiveReason, "赠送");
  assert.ok(mergeTarget(database.db, getItem(archived.id)!));
  changeRecords(ids, "archive", "restore", true);
  assert.equal(getItem(i.id)!.quantity, 5);
  deleteItem(i.id);
  changeRecords(new Set([i.id]), "trash", "purge");
  assert.equal(getItem(i.id), undefined);
  assert.equal(getItemTags(i.id).length, 0);
});

test("仅接受 V2，拒绝分类环和非法数量", () => {
  const next = deepClone(DEFAULT_DB);
  assert.throws(() => validateImportedDB({ ...next, version: 1 }), /V2/);
  assert.equal(validateImportedDB(next), true);
  next.categories[0].parentId = next.categories[0].id;
  assert.throws(() => validateImportedDB(next), /分类层级/);
  next.categories[0].parentId = null;
  next.items[0].quantity = -1;
  assert.throws(() => validateImportedDB(next), /数量/);
});

test("归档信息修改、属性不匹配和分类失效恢复", async () => {
  const { archive, mergeTarget, changeRecords } =
    await import("../src/app/services/records.ts");
  const item = database.db.items.find((i) => i.quantity > 1);
  assert.ok(item);
  const fields = {
    archiveReason: "赠送",
    archivedAt: "2020-01-01",
    archiveNote: "",
  };
  archive([item.id], fields, 1);
  const id = database.db.items.find((i) => i.sourceItemId === item.id)!.id;
  archive(
    [id],
    { ...fields, archiveReason: "出售", archiveNote: "二手出售" },
    undefined,
    true,
  );
  database.updateDB((d) => {
    d.items.find((i) => i.id === item.id)!.description = "已修改";
  });
  assert.equal(mergeTarget(database.db, getItem(id)!), null);
  database.updateDB((d) => {
    d.items.find((i) => i.id === id)!.categoryId = "lost-category";
  });
  assert.throws(
    () => changeRecords(new Set([id]), "archive", "restore"),
    /分类/,
  );
  changeRecords(new Set([id]), "archive", "restore", false, {
    [id]: item.categoryId,
  });
  assert.equal(getItem(id)!.categoryId, item.categoryId);
  assert.equal(getItem(id)!.status, 0);
});
test("属性只向后代继承，必填校验覆盖批量移动", async () => {
  const { getApplicableAttributes } = await import("../src/app/core/query.ts");
  database.updateDB((d) => {
    for (const id of ["cat-furniture", "cat-sofa"])
      d.attributeDefinitions.push({
        ...d.attributeDefinitions[0],
        id,
        systemId: "sys-home",
        categoryId: id,
        required: true,
      });
  });
  const ids = (id: string) =>
    getApplicableAttributes("sys-home", id)
      .filter((a) => a.categoryId)
      .map((a) => a.id);
  assert.deepEqual(ids("cat-furniture"), ["cat-furniture"]);
  assert.deepEqual(ids("cat-sofa"), ["cat-furniture", "cat-sofa"]);
  assert.throws(
    () => applyBatch([getItem("item-3")!], "categoryId", "cat-furniture"),
    /必填/,
  );
  applyBatch([getItem("item-3")!], "delete", []);
  assert.equal(getItem("item-3")!.updatedAt, getItem("item-3")!.deletedAt);
});
test("字段顺序不产生差异，非法时间不能通过校验", async () => {
  const { difference } = await import("../src/app/core/lifecycle.ts");
  const data = deepClone(DEFAULT_DB);
  data.items[0] = Object.fromEntries(
    Object.entries(data.items[0]).reverse(),
  ) as Item;
  assert.equal(difference(DEFAULT_DB, data), "内容相同");
  data.items[0].updatedAt = "oops";
  assert.throws(() => validateImportedDB(data), /updatedAt/);
});
test("拒绝重复标签关联并识别归档原因", async () => {
  const d = deepClone(DEFAULT_DB);
  d.itemTags.push({ ...d.itemTags[0] });
  assert.throws(() => validateImportedDB(d), /关联重复/);
  const { reasonName } = await import("../src/app/core/lifecycle.ts");
  assert.equal(reasonName("消耗完毕"), "耗尽");
});

test("跨系统移动整批校验，保留标签、数量和作用域外的属性", async () => {
  const { moveItems, planMove } = await import("../src/app/services/move.ts");
  database.updateDB((d) => {
    d.attributeDefinitions[0].systemId = "sys-digital";
    d.attributeDefinitions[0].required = true;
    d.itemAttributes.push({
      id: "hidden",
      itemId: "item-3",
      attributeId: "attr-brand",
      value: "secret-brand",
    });
    d.items[3].name = "iPhone";
  });
  const items = [getItem("item-3")!, getItem("item-4")!];
  const before = storage.get(STORAGE_KEY);
  assert.equal(planMove(items, "sys-digital", "cat-phone").duplicates, 1);
  assert.throws(() => moveItems(items, "sys-home", "cat-phone"), /目标/);
  assert.throws(() => moveItems(items, "sys-digital", "cat-phone"), /必填/);
  assert.equal(storage.get(STORAGE_KEY), before);
  assert.equal(
    moveItems(items, "sys-digital", "cat-phone", {
      "item-4": { "attr-brand": "测试" },
    }),
    2,
  );
  assert.equal(getItem("item-4")!.quantity, 2);
  assert.equal(getItemTags("item-3")[0].id, "tag-home");
  const moved = getItem("item-3")!;
  assert.equal(moveItems([moved], "sys-digital", "cat-phone"), 0);
  assert.ok(matchesItem(moved, "secret-brand"));
  moveItems([moved], "sys-home", "cat-sofa");
  assert.equal(getAttributeValue("item-3", "attr-brand"), "secret-brand");
  assert.ok(!matchesItem(getItem("item-3")!, "secret-brand"));
});

test("移动前暂存失败或其他窗口已写入时，禁止覆盖", async (t) => {
  const { moveItems } = await import("../src/app/services/move.ts");
  const original = storage.get(STORAGE_KEY)!;
  const move = () =>
    moveItems([getItem("item-3")!], "sys-digital", "cat-phone");
  try {
    storage.set(STORAGE_KEY, original + " ");
    assert.throws(move, /其他窗口/);
    assert.equal(storage.get(STORAGE_KEY), original + " ");
  } finally {
    storage.set(STORAGE_KEY, original);
  }
  t.mock.method(localStorage, "setItem", (key: string, value: string) => {
    if (key.startsWith("woo_backup_pending_")) throw new Error("quota");
    storage.set(key, value);
  });
  assert.throws(move, /暂存失败/);
  assert.equal(storage.get(STORAGE_KEY), original);
  assert.equal(getItem("item-3")!.systemId, "sys-home");
});
test("上传成功但记录失败时明确提示，命名空间切换中止读取", async (t) => {
  const config = {
    url: "https://example.invalid",
    key: "sb_publishable_test",
    data_namespace: "同步边界",
  };
  sync.saveSupabaseConfig(config);
  t.mock.method(globalThis, "fetch", async () =>
    Response.json([{ updated_at: new Date().toISOString(), data: DEFAULT_DB }]),
  );
  const request = sync.fetchSnapshot(config);
  sync.saveSupabaseConfig({ ...config, data_namespace: "其他" });
  await assert.rejects(request, /同步目标/);
  sync.saveSupabaseConfig(config);
  t.mock.method(localStorage, "setItem", () => {
    throw Error("quota");
  });
  await assert.rejects(
    sync.writeSnapshot(config, { exists: false, data: null, updatedAt: null }),
    /云端已写入/,
  );
  assert.deepEqual(sync.getSupabaseSyncMeta(), {});
});
test("恢复必填属性缺失时整批回滚，零和否均有效", async () => {
  const { changeRecords } = await import("../src/app/services/records.ts");
  const { isEmptyAttribute } = await import("../src/app/utils/format.ts");
  assert.deepEqual([0, false, "  ", [], null].map(isEmptyAttribute), [
    false,
    false,
    true,
    true,
    true,
  ]);
  deleteItem("item-3");
  database.updateDB((d) => {
    d.attributeDefinitions.find((x) => x.id === "attr-price")!.required = true;
  });
  const ids = new Set(["item-3"]);
  assert.throws(
    () =>
      changeRecords(
        ids,
        "trash",
        "restore",
        false,
        {},
        { "item-3": { "attr-price": "  " } },
      ),
    /必填/,
  );
  assert.ok(getItem("item-3")!.deletedAt);
  changeRecords(
    ids,
    "trash",
    "restore",
    false,
    {},
    { "item-3": { "attr-price": 0 } },
  );
  assert.equal(getAttributeValue("item-3", "attr-price"), 0);
});
test("属性值按类型验证，拒绝隐式转换和无效日历日期，保留合法 V2 原值", () => {
  const cases: [string, Value, boolean][] = [
    ["NUMBER", true, false],
    ["NUMBER", ["12"], false],
    ["BOOLEAN", ["true"], false],
    ["TEXT", ["a"], false],
    ["DATE", "2025-02-30", false],
    ["DATE", "2024-02-29", true],
    ["NUMBER", "-1.5e2", true],
    ["NUMBER", 0, true],
    ["BOOLEAN", "false", true],
    ["BOOLEAN", false, true],
    ["SELECT", ["a"], false],
    ["MULTI_SELECT", ["a"], true],
    ["NUMBER", "1e999", false],
  ];
  for (const [dataType, value, valid] of cases) {
    const data: Inventory = deepClone(DEFAULT_DB);
    const item = data.items[0];
    data.attributeDefinitions.push({
      id: "sampleType",
      name: "校验字段",
      order: 0,
      description: "",
      categoryId: null,
      systemId: null,
      required: false,
      options: dataType.endsWith("SELECT") ? ["a"] : null,
      dataType,
    });
    data.itemAttributes.push({
      id: "sampleValue",
      itemId: item.id,
      attributeId: "sampleType",
      value,
    });
    const before = JSON.stringify(data);
    if (valid) assert.ok(validateImportedDB(data));
    else
      assert.throws(
        () => validateImportedDB(data),
        (err: Error) => err.message.includes(item.name + " · 校验字段"),
      );
    assert.equal(JSON.stringify(data), before);
  }
});

test("未分类跨系统移动、归档恢复与导入校验", async () => {
  const { moveItems } = await import("../src/app/services/move.ts");
  const { archive, changeRecords } =
    await import("../src/app/services/records.ts");
  const id = "item-1";
  const row = () => getItem(id)!;
  assert.equal(moveItems([row()], "sys-digital", null), 1);
  assert.equal(moveItems([row()], "sys-other", null), 1);
  assert.equal(row().systemId, "sys-other");
  assert.equal(moveItems([row()], "sys-other", null), 0);
  archive([id], {
    archiveReason: "出售",
    archiveNote: "",
    archivedAt: "2025-01-01",
  });
  changeRecords(new Set([id]), "archive", "restore");
  assert.equal(row().categoryId, null);
  assert.equal(getItemTags(id).length, 2);
  const data = deepClone(database.db);
  validateImportedDB(data);
  for (const ref of ["", "unknown", "cat-phone"]) {
    data.items.find((i) => i.id === id)!.categoryId = ref;
    assert.throws(() => validateImportedDB(data));
  }
});
test("标签排除对整个匹配结果取反，独立于状态排除", async () => {
  const { state } = await import("../src/app/state.ts");
  const { getFilteredItems } = await import("../src/app/services/search.ts");
  state.$reset();
  try {
    const count = () => getFilteredItems(null).length;
    state.excludeStatus = true;
    state.excludeTags = true;
    assert.equal(count(), 4);
    state.statuses = ["4"];
    assert.equal(count(), 3);
    state.tagIds = ["tag-work", "tag-home"];
    assert.equal(count(), 2);
    state.tagMatch = "AND";
    assert.equal(count(), 3);
    state.tagIds = ["tag-work", "tag-important"];
    assert.equal(count(), 2);
    state.excludeTags = false;
    assert.equal(count(), 1);
  } finally {
    state.$reset();
  }
});
