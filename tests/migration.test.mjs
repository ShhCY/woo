import test from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { migrateStorage } from "../src/migration.ts";
class Storage {
  getItem(k) {
    return this[k] ?? null;
  }
  setItem(k, v) {
    this[k] = v;
  }
}
test("旧库存、配置、备份完整复制且不会再次覆盖", async () => {
  const s = new Storage();
  s.wuji_inventory_storage_v1 = '{"version":2}';
  s.wuji_inventory_data_meta_v1_test = "ignored";
  s["wuji_inventory_data_meta_v1:default"] = "time";
  s.wuji_inventory_supabase_config_v1 = "config";
  await new Promise((resolve) => {
    const r = indexedDB.open("wuji_backups", 1);
    r.onupgradeneeded = () =>
      r.result
        .createObjectStore("snapshots", { keyPath: "id" })
        .add({ id: "old", raw: "original" });
    r.onsuccess = () => {
      r.result.close();
      resolve();
    };
  });
  await migrateStorage(s);
  assert.equal(s.woo_inventory_storage_v1, s.wuji_inventory_storage_v1);
  assert.equal(s.woo_inventory_supabase_config_v1, "config");
  assert.equal(s["woo_inventory_data_meta_v1:default"], "time");
  s.woo_inventory_storage_v1 = "new";
  await migrateStorage(s);
  assert.equal(s.woo_inventory_storage_v1, "new");
  const row = await new Promise((resolve) => {
    const r = indexedDB.open("woo_backups");
    r.onsuccess = () => {
      const q = r.result
        .transaction("snapshots")
        .objectStore("snapshots")
        .get("old");
      q.onsuccess = () => resolve(q.result);
    };
  });
  assert.equal(row.raw, "original");
});
test("存在不同库存时中止", async () => {
  const s = new Storage();
  s.wuji_inventory_storage_v1 = "old";
  s.woo_inventory_storage_v1 = "new";
  await assert.rejects(migrateStorage(s), /不一致/);
  assert.equal(s.woo_inventory_storage_v1, "new");
});
