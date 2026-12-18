import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { STORAGE_KEY, DATA_VERSION } from "../js/config.js";
import { DEFAULT_DB, deepClone } from "../js/core/model.js";
import { validateImportedDB } from "../js/core/validation.js";

// 只使用内存和测试数据，不读取用户浏览器或真实 Supabase 项目。
const storage = new Map();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k) => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, v),
  },
});
const database = await import("../js/core/database.js");
const { applyBatch } = await import("../js/services/batch.js");
const { saveItem, deleteItem, findDuplicates } = await import("../js/services/item.js");
const { getItem, getItemTags, getAttributeValue } = await import("../js/core/query.js");
const { matchesItem, sortItems } = await import("../js/services/search.js");
const sync = await import("../js/services/supabase.js");
beforeEach(() => database.replaceDB(deepClone(DEFAULT_DB)));

test("V2 数据、原有键名和导入校验", () => {
  assert.equal(STORAGE_KEY, "wuji_inventory_storage_v1");
  assert.equal(DATA_VERSION, 2);
  const saved = JSON.parse(storage.get(STORAGE_KEY));
  assert.deepEqual(saved, DEFAULT_DB);
  validateImportedDB(saved);
  assert.throws(() => validateImportedDB({ ...saved, version: 3 }));
  assert.throws(() => validateImportedDB({ ...saved, itemTags: [{ itemId: "missing" }] }));
});

test("物品写入、搜索、数量排序和关联清理", () => {
  const data = { name: "Test", systemId: "sys-digital", categoryId: "cat-phone", quantity: 7, status: 0 };
  const item = saveItem(null, data, ["tag-work"], { "attr-brand": "TestBrand" });
  assert.equal(findDuplicates(data.systemId, null, " TEST ")[0].id, item.id);
  assert.ok(matchesItem(item, "testbrand"));
  assert.equal(sortItems(database.db.items, "quantity-desc")[0].id, item.id);
  applyBatch([item], "add", ["tag-work"]);
  assert.equal(getItemTags(item.id).length, 1);
  applyBatch([item], "quantity", 2);
  assert.equal(getItem(item.id).quantity, 2);
  assert.equal(getAttributeValue(item.id, "attr-brand"), "TestBrand");
  deleteItem(item.id);
  assert.ok(getItem(item.id).deletedAt);
  assert.equal(getItemTags(item.id).length, 1);
  assert.equal(getAttributeValue(item.id, "attr-brand"), "TestBrand");
  validateImportedDB(JSON.parse(storage.get(STORAGE_KEY)));
});

test("批量移动遇到必填属性时整批取消，删除保留可恢复记录", () => {
  const items = database.db.items.filter((i) => i.systemId === "sys-digital");
  database.updateDB((draft) => {
    draft.attributeDefinitions.find((a) => a.id === "attr-brand").required = true;
  });
  const saved = storage.get(STORAGE_KEY);
  assert.throws(() => applyBatch(items, "categoryId", "cat-phone"), /必填属性/);
  assert.equal(storage.get(STORAGE_KEY), saved);
  applyBatch(items, "delete");
  assert.ok(items.every((i) => getItem(i.id).deletedAt));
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
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url.pathname, "/rest/v1/wuji_inventory_data");
    assert.equal(url.searchParams.get("data_namespace"), "eq.个人 & 工作");
    assert.equal(url.searchParams.get("updated_at"), "eq.previous");
    assert.equal(options.cache, "no-store");
    assert.deepEqual(JSON.parse(options.body), { data: database.db });
    return Response.json([]);
  });
  await assert.rejects(sync.inventoryRequest(config, "PATCH", "previous"), /云端版本已变化/);
});

test("远端时间戳与上次同步不符时在写入前中止", () => {
  const config = { url: "https://example.invalid", data_namespace: "独立测试" };
  sync.saveSupabaseConfig(config);
  sync.saveSupabaseSyncMeta({ updatedAt: "old" });
  assert.throws(() => sync.checkUpload(config, { exists: true, updatedAt: "changed" }), /已阻止/);
  assert.equal(sync.checkUpload(config, { exists: true, updatedAt: "old" }).updatedAt, "old");
});

test("部分归档保留数量、关联；回收站恢复原位置；确认后合并", async () => {
  const { archive, changeRecords, mergeTarget } = await import("../js/services/records.js");
  const { itemCount } = await import("../js/services/statistics.js");
  const i = saveItem(
    null,
    { name: "测试", systemId: "sys-digital", categoryId: "cat-phone", quantity: 5, status: 0 },
    ["tag-work"],
    { "attr-brand": "A" },
  );
  const count = itemCount();
  archive([i.id], { archivedAt: "2020-01-01", archiveReason: "赠送", archiveNote: "" }, 2);
  const archived = database.db.items.find((x) => x.sourceItemId === i.id);
  assert.equal(itemCount(), count);
  assert.equal(getItem(i.id).quantity, 3);
  assert.equal(getItemTags(archived.id).length, 1);
  assert.equal(getAttributeValue(archived.id, "attr-brand"), "A");
  const ids = new Set([archived.id]);
  changeRecords(ids, "archive", "delete");
  changeRecords(ids, "trash", "restore");
  assert.equal(getItem(archived.id).archiveReason, "赠送");
  assert.ok(mergeTarget(database.db, getItem(archived.id)));
  changeRecords(ids, "archive", "restore", true);
  assert.equal(getItem(i.id).quantity, 5);
  deleteItem(i.id);
  changeRecords(new Set([i.id]), "trash", "purge");
  assert.equal(getItem(i.id), undefined);
  assert.equal(getItemTags(i.id).length, 0);
});

test("V1 迁移保留库存及关联，拒绝分类环和非法数量", async () => {
  const { migrate } = await import("../js/core/lifecycle.js");
  const old = deepClone(DEFAULT_DB);
  old.version = 1;
  delete old.items[0].archivedAt;
  const next = migrate(old);
  assert.equal(next.items[0].archivedAt, null);
  assert.equal(old.version, 1);
  assert.equal(validateImportedDB(next), true);
  next.categories[0].parentId = next.categories[0].id;
  assert.throws(() => validateImportedDB(next), /分类层级/);
  next.categories[0].parentId = null;
  next.items[0].quantity = -1;
  assert.throws(() => validateImportedDB(next), /数量/);
});

test("归档信息修改、属性不匹配和分类失效恢复", async () => {
  const { archive, mergeTarget, changeRecords } = await import("../js/services/records.js");
  const item = database.db.items.find((i) => i.quantity > 1);
  const fields = { archiveReason: "赠送", archivedAt: "2020-01-01", archiveNote: "" };
  archive([item.id], fields, 1);
  const id = database.db.items.find((i) => i.sourceItemId === item.id).id;
  archive([id], { ...fields, archiveReason: "出售", archiveNote: "二手出售" }, undefined, true);
  database.updateDB((d) => {
    d.items.find((i) => i.id === item.id).description = "已修改";
  });
  assert.equal(mergeTarget(database.db, getItem(id)), null);
  database.updateDB((d) => {
    d.items.find((i) => i.id === id).categoryId = "lost-category";
  });
  assert.throws(() => changeRecords(new Set([id]), "archive", "restore"), /分类/);
  changeRecords(new Set([id]), "archive", "restore", false, { [id]: item.categoryId });
  assert.equal(getItem(id).categoryId, item.categoryId);
  assert.equal(getItem(id).status, 0);
});
