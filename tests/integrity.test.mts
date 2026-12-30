import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_DB } from "./sample.ts";
import { STORAGE_KEY } from "../src/app/config.ts";
const storage = new Map<string, string>();
const fixture = structuredClone(DEFAULT_DB);
fixture.itemTags.push({ ...fixture.itemTags[0] });
const raw = JSON.stringify(fixture);
storage.set(STORAGE_KEY, raw);
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  },
});
Object.defineProperty(globalThis, "navigator", {
  value: {},
  configurable: true,
});
const { inspectInventory, loadWarning, replaceDB, withInventoryWrite } =
  await import("../src/app/core/database.ts");
test("无 Web Locks 时检查库存原文，修复授权限于已确认的候选库存", async () => {
  assert.ok(loadWarning);
  assert.throws(() => replaceDB(DEFAULT_DB, "完整性修复前"), /读取失败/);
  const plan = inspectInventory();
  assert.equal(plan.count, 1);
  storage.set(STORAGE_KEY, "external");
  await assert.rejects(plan.repair(), /其他窗口/);
  assert.equal(storage.get(STORAGE_KEY), "external");
  storage.set(STORAGE_KEY, raw);
  await plan.repair();
  assert.equal((await import("../src/app/core/database.ts")).loadWarning, "");
  assert.deepEqual(JSON.parse(storage.get(STORAGE_KEY)!), DEFAULT_DB);
  await assert.rejects(plan.repair(), /重新检查/);
  await withInventoryWrite(() => replaceDB(DEFAULT_DB));
});
