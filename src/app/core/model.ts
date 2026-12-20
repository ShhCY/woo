import { DATA_VERSION } from "../config.ts";
import { now } from "../utils/date.ts";

export const DEFAULT_DB: Inventory = {
  version: DATA_VERSION,
  systems: [],
  categories: [],
  items: [],
  tagDefinitions: [],
  attributeDefinitions: [],
  itemTags: [],
  itemAttributes: [],
};
export function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}
export function orderOf(row: Ordered) {
  const value = Number(row?.order);
  return Number.isSafeInteger(value) ? value : 0;
}
export function compareOrder(a: Ordered, b: Ordered) {
  return orderOf(a) - orderOf(b);
}
export function nextOrder(rows: Ordered[]) {
  return rows.reduce((max, row) => Math.max(max, orderOf(row)), 0) + 1;
}
export function touch(entity: { updatedAt?: string }) {
  entity.updatedAt = now();
}
