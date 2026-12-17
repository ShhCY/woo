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

test("V1 数据、原有键名和导入校验", () => {
  assert.equal(STORAGE_KEY, "wuji_inventory_storage_v1");
  assert.equal(DATA_VERSION, 1);
  const saved = JSON.parse(storage.get(STORAGE_KEY));
  assert.deepEqual(saved, DEFAULT_DB);
  validateImportedDB(saved);
  assert.throws(() => validateImportedDB({ ...saved, version: 2 }));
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
  assert.equal(getItem(item.id), undefined);
  assert.equal(getItemTags(item.id).length, 0);
  assert.equal(getAttributeValue(item.id, "attr-brand"), "");
  validateImportedDB(JSON.parse(storage.get(STORAGE_KEY)));
});

test("批量移动遇到必填属性时整批取消，删除同步清理关联", () => {
  const items = database.db.items.filter((i) => i.systemId === "sys-digital");
  database.updateDB((draft) => {
    draft.attributeDefinitions.find((a) => a.id === "attr-brand").required = true;
  });
  const saved = storage.get(STORAGE_KEY);
  assert.throws(() => applyBatch(items, "categoryId", "cat-phone"), /必填属性/);
  assert.equal(storage.get(STORAGE_KEY), saved);
  applyBatch(items, "delete");
  assert.ok(items.every((i) => !getItem(i.id)));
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
