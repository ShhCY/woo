import { computed } from "vue";
import { current } from "../core/lifecycle.ts";
import { db } from "../core/database.ts";
import {
  getApplicableAttributes,
  getCategoryPath,
  getDescendantCategoryIds,
  getItemAttributes,
  getItemTags,
  getSystem,
} from "../core/query.ts";
import { state } from "../state.ts";
import { formatAttributeValue, isEmptyAttribute } from "../utils/format.ts";

export type ItemSort =
  `${"updatedAt" | "createdAt" | "name" | "quantity"}-${"asc" | "desc"}`;
export function isItemSort(value: unknown): value is ItemSort {
  return typeof value === "string" && SORT_OPTIONS.has(value);
}
export const SORT_OPTIONS: ReadonlyMap<string, string> = new Map([
  ["updatedAt-desc", "更新 · 最新优先"],
  ["updatedAt-asc", "更新 · 最早优先"],
  ["createdAt-desc", "创建 · 最新优先"],
  ["createdAt-asc", "创建 · 最早优先"],
  ["name-asc", "名称 · 升序"],
  ["name-desc", "名称 · 降序"],
  ["quantity-desc", "数量 · 从多到少"],
  ["quantity-asc", "数量 · 从少到多"],
]);
export const collator = new Intl.Collator("zh-CN", {
  numeric: true,
  sensitivity: "base",
});
export function sortItems(items: Item[], sort = state.sort) {
  const [field, direction] = sort.split("-");
  const sign = direction === "desc" ? -1 : 1;
  return items.slice().sort((a, b) => {
    if (field === "name") return sign * collator.compare(a.name, b.name);
    if (field === "quantity")
      return sign * (Number(a.quantity) - Number(b.quantity));
    const x = Date.parse(field === "createdAt" ? a.createdAt : a.updatedAt),
      y = Date.parse(field === "createdAt" ? b.createdAt : b.updatedAt);
    if (!Number.isFinite(x) || !Number.isFinite(y))
      return Number(Number.isFinite(y)) - Number(Number.isFinite(x));
    return sign * (x - y);
  });
}

const searchIndex = computed(
  () => new Map(db.items.map((item) => [item, searchText(item)])),
);
function searchText(item: Item) {
  const attributes = getItemAttributes(item.id);
  const visible = attributes.length
    ? getApplicableAttributes(item.systemId, item.categoryId)
    : [];
  const text = [
    item.name,
    item.description,
    getSystem(item.systemId)?.name,
    getCategoryPath(item.categoryId),
    ...getItemTags(item.id).map((tag) => tag.name),
    ...attributes.map(({ attributeId, value }) => {
      const attr = visible.find((a) => a.id === attributeId);
      return attr && !isEmptyAttribute(value)
        ? formatAttributeValue(attr, value)
        : "";
    }),
  ]
    .join(" ")
    .toLowerCase();
  return text;
}
export function matchesItem(item: Item, query: string) {
  if (!query.trim()) return true;
  const terms = query.trim().toLowerCase().split(/\s+/);
  const text = searchIndex.value.get(item) ?? searchText(item);
  return terms.every((term) => text.includes(term));
}
export function getFilteredItems(systemId: string | null) {
  const categories = state.categoryId
    ? new Set(getDescendantCategoryIds(state.categoryId))
    : null;
  return sortItems(
    db.items.filter(current).filter((item) => {
      if (systemId && item.systemId !== systemId) return false;
      if (state.categoryScope === "uncategorized" && item.categoryId !== null)
        return false;
      if (state.categoryScope === "categorized" && item.categoryId === null)
        return false;
      if (categories && (!item.categoryId || !categories.has(item.categoryId)))
        return false;
      if (
        state.statuses.length &&
        state.statuses.includes(String(item.status)) === state.excludeStatus
      )
        return false;
      if (state.tagIds.length) {
        const ids = getItemTags(item.id).map((t) => t.id);
        const matched =
          state.tagMatch === "AND"
            ? state.tagIds.every((id) => ids.includes(id))
            : state.tagIds.some((id) => ids.includes(id));
        if (matched === state.excludeTags) return false;
      }
      return !state.keyword.trim() || matchesItem(item, state.keyword);
    }),
  );
}
