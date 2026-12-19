import { current } from "../core/lifecycle.js";
import { db } from "../core/database.js";
import {
  getAttribute,
  getCategoryPath,
  getDescendantCategoryIds,
  getItemAttributes,
  getItemTags,
  getSystem,
} from "../core/query.js";
import { state } from "../state.js";
import { formatAttributeValue, isEmptyAttribute } from "../utils/format.js";

export const SORT_OPTIONS = new Map([
  ["updatedAt-desc", "更新 · 最新优先"],
  ["updatedAt-asc", "更新 · 最早优先"],
  ["createdAt-desc", "创建 · 最新优先"],
  ["createdAt-asc", "创建 · 最早优先"],
  ["name-asc", "名称 · 升序"],
  ["name-desc", "名称 · 降序"],
  ["quantity-desc", "数量 · 从多到少"],
  ["quantity-asc", "数量 · 从少到多"],
]);
const collator = new Intl.Collator("zh-CN", { numeric: true, sensitivity: "base" });
export function sortItems(items, sort = state.sort) {
  const [field, direction] = sort.split("-");
  const sign = direction === "desc" ? -1 : 1;
  return items.slice().sort((a, b) => {
    if (field === "name") return sign * collator.compare(a.name, b.name);
    if (field === "quantity") return sign * (Number(a.quantity) - Number(b.quantity));
    const x = Date.parse(a[field]),
      y = Date.parse(b[field]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return Number.isFinite(y) - Number.isFinite(x);
    return sign * (x - y);
  });
}
export function matchesItem(item, query) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  const text = [
    item.name,
    item.description,
    getSystem(item.systemId)?.name,
    getCategoryPath(item.categoryId),
    ...getItemTags(item.id).map((tag) => tag.name),
    ...getItemAttributes(item.id).map(({ attributeId, value }) => {
      const attr = getAttribute(attributeId);
      return attr && !isEmptyAttribute(value) ? formatAttributeValue(attr, value) : "";
    }),
  ]
    .join(" ")
    .toLowerCase();
  return terms.every((term) => text.includes(term));
}
export function getFilteredItems(systemId) {
  return sortItems(
    db.items.filter(current).filter((item) => {
      if (systemId && item.systemId !== systemId) return false;
      if (state.categoryId) {
        const ids = getDescendantCategoryIds(state.categoryId);
        if (!ids.includes(item.categoryId)) return false;
      }
      if (state.statuses.length && !state.statuses.includes(String(item.status))) return false;
      if (state.tagIds.length) {
        const ids = getItemTags(item.id).map((t) => t.id);
        const matched =
          state.tagMatch === "AND"
            ? state.tagIds.every((id) => ids.includes(id))
            : state.tagIds.some((id) => ids.includes(id));
        if (!matched) return false;
      }
      return !state.keyword.trim() || matchesItem(item, state.keyword);
    }),
  );
}
