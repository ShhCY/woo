import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_DB } from "./sample.ts";
const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
  },
});
const { replaceDB, db } = await import("../src/app/core/database.ts");
const { getFilteredItems } = await import("../src/app/services/search.ts");
const { state } = await import("../src/app/state.ts");
const { categoryCount, itemCount, totalQuantity, statusCount } =
  await import("../src/app/services/statistics.ts");
const { getItem, getItemTags } = await import("../src/app/core/query.ts");
for (const count of [500, 2000, 10000]) {
  test(count + " 条库存的索引、搜索及快照切换", (t) => {
    const fixture = structuredClone(DEFAULT_DB);
    const first = fixture.items[0],
      tag = fixture.tagDefinitions[0];
    fixture.items = Array.from({ length: count }, (_, i) => ({
      ...first,
      id: "sample-" + i,
      name: "样本 " + i,
      status: i % 2,
      quantity: 2,
    }));
    fixture.itemTags = fixture.items.map(({ id }) => ({
      itemId: id,
      tagId: tag.id,
    }));
    const writeStart = performance.now();
    replaceDB(fixture);
    t.diagnostic(
      "校验和写入 " + (performance.now() - writeStart).toFixed(1) + " ms",
    );
    state.categoryId = first.categoryId;
    state.statuses = ["0"];
    state.keyword = "样本 " + tag.name;
    const start = performance.now();
    assert.equal(getFilteredItems(first.systemId).length, count / 2);
    assert.equal(itemCount(), count);
    assert.ok(first.categoryId);
    assert.equal(categoryCount(first.categoryId), count);
    assert.equal(totalQuantity(first.systemId), 2 * count);
    assert.equal(statusCount(0), count / 2);
    assert.equal(getItem("sample-0"), db.items[0]);
    assert.equal(getItemTags("sample-0")[0].name, tag.name);
    t.diagnostic(
      "索引和筛选 " + (performance.now() - start).toFixed(1) + " ms",
    );
    replaceDB(structuredClone(DEFAULT_DB));
    assert.equal(getItem("sample-0"), undefined);
    assert.equal(getFilteredItems(null).length, 0);
  });
}
