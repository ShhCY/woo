import { db, replaceDB } from "../core/database.js";
import { deepClone, touch } from "../core/model.js";
import { getApplicableAttributes, getAttributeValue } from "../core/query.js";

export function applyBatch(items, op, value) {
  const ids = new Set(items.map((i) => i.id));
  const next = deepClone(db);
  let changed = 0;
  if (op === "delete") {
    next.items
      .filter((item) => ids.has(item.id))
      .forEach((item) => (item.deletedAt = new Date().toISOString()));
    changed = ids.size;
  } else {
    if (op === "categoryId") {
      const attrs = getApplicableAttributes(items[0].systemId, value);
      const missing = attrs.find(
        (a) =>
          a.required &&
          items.some((i) => {
            const v = getAttributeValue(i.id, a.id);
            return v == null || v === "" || (Array.isArray(v) && !v.length);
          }),
      );
      if (missing) throw new Error("部分物品缺少目标分类的必填属性「" + missing.name + "」，请单独编辑。");
      // 保留原分类的属性值，移回时仍可使用。
    }
    const tagChanges = new Set();
    if (op === "add" || op === "remove") {
      const tags = new Set(value);
      const existing = new Map();
      next.itemTags = next.itemTags.filter(({ itemId, tagId }) => {
        if (!ids.has(itemId) || !tags.has(tagId)) return true;
        if (op === "remove") {
          tagChanges.add(itemId);
          return false;
        }
        if (!existing.has(itemId)) existing.set(itemId, new Set());
        existing.get(itemId).add(tagId);
        return true;
      });
      if (op === "add")
        for (const itemId of ids) {
          for (const tagId of tags) {
            if (existing.get(itemId)?.has(tagId)) continue;
            next.itemTags.push({ itemId, tagId });
            tagChanges.add(itemId);
          }
        }
    }
    for (const item of next.items) {
      if (!ids.has(item.id)) continue;
      if (op === "add" || op === "remove") {
        if (!tagChanges.has(item.id)) continue;
      } else {
        if (item[op] === value) continue;
        item[op] = value;
      }
      touch(item);
      changed++;
    }
  }
  try {
    replaceDB(next, op === "delete" ? "批量移入回收站前" : undefined);
  } catch {
    throw new Error("本地保存失败，请检查存储空间。");
  }
  return changed;
}
