import { getCategory } from "../core/query.ts";
import { current } from "../core/lifecycle.ts";
import { db } from "../core/database.ts";

import { computed } from "vue";
const totals = computed(() => {
  const map = new Map<
    string | null,
    {
      records: number;
      quantity: number;
      uncategorized: number;
      statuses: number[];
    }
  >();
  const categoryTotals = new Map<string, number>();
  for (const item of db.items) {
    if (!current(item)) continue;
    if (item.categoryId !== null)
      categoryTotals.set(
        item.categoryId,
        (categoryTotals.get(item.categoryId) ?? 0) + 1,
      );
    for (const key of [null, item.systemId]) {
      const group = map.get(key) ?? {
        records: 0,
        quantity: 0,
        uncategorized: 0,
        statuses: [0, 0, 0, 0, 0],
      };
      group.records++;
      if (item.categoryId === null) group.uncategorized++;
      group.quantity += item.quantity;
      group.statuses[item.status]++;
      map.set(key, group);
    }
  }
  const subtree = new Map(categoryTotals);
  for (const [id, n] of categoryTotals) {
    for (
      let cat = getCategory(id);
      cat?.parentId;
      cat = getCategory(cat.parentId)
    ) {
      subtree.set(cat.parentId, (subtree.get(cat.parentId) ?? 0) + n);
    }
  }
  return { map, subtree };
});
export function uncategorizedCount(id: string | null) {
  return totals.value.map.get(id)?.uncategorized ?? 0;
}
export function itemCount(systemId: string | null = null) {
  return totals.value.map.get(systemId)?.records ?? 0;
}
export function totalQuantity(systemId: string | null = null) {
  return totals.value.map.get(systemId)?.quantity ?? 0;
}
export function statusCount(status: number, systemId: string | null = null) {
  return totals.value.map.get(systemId)?.statuses[status] ?? 0;
}
export function categoryCount(id: string) {
  return totals.value.subtree.get(id) ?? 0;
}
