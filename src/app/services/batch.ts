import { db, replaceDB } from "../core/database.ts";
import { deepClone, touch } from "../core/model.ts";
import { moveItems } from "./move.ts";

export function applyBatch(
  items: Item[],
  op: string,
  value: number | string | string[],
) {
  if (op === "categoryId")
    return moveItems(items, items[0].systemId, String(value));
  const ids = new Set(items.map((i) => i.id));
  const next = deepClone(db);
  let changed = 0;
  if (op === "delete") {
    next.items
      .filter((item) => ids.has(item.id))
      .forEach((item) => {
        item.deletedAt = item.updatedAt = new Date().toISOString();
      });
    changed = ids.size;
  } else {
    const tagChanges = new Set();
    if (op === "add" || op === "remove") {
      const tags = new Set(Array.isArray(value) ? value : [String(value)]);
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
        if (op === "status" || op === "quantity") {
          if (item[op] === value) continue;
          item[op] = Number(value);
        } else throw Error("未知操作");
      }
      touch(item);
      changed++;
    }
  }
  replaceDB(next, op === "delete" ? "批量移入回收站前" : undefined);
  return changed;
}
