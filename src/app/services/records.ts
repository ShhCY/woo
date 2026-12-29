import { supplement, type Supplements } from "./move.ts";
import { updateDB } from "../core/database.ts";
import { current, lifecycleFields, reasons } from "../core/lifecycle.ts";
import { removeItems } from "./item.ts";
import { uid } from "../utils/id.ts";

export function archive(
  ids: Iterable<string>,
  fields: { archiveReason: string; archiveNote: string; archivedAt: string },
  quantity?: number,
  editing = false,
) {
  if (
    !reasons.includes(fields.archiveReason) ||
    !Number.isFinite(Date.parse(fields.archivedAt)) ||
    fields.archivedAt > new Date().toLocaleDateString("sv-SE")
  )
    throw Error("请选择有效原因及过去或今天的日期");
  updateDB((d) => {
    for (const id of ids) {
      let row = d.items.find((i) => i.id === id);
      if (!row || row.deletedAt || Boolean(row.archivedAt) !== editing)
        throw Error("记录状态已变化");
      const n = quantity ?? row.quantity;
      if (!Number.isSafeInteger(n) || n < 1 || n > row.quantity)
        throw Error("归档数量超出范围");
      if (!editing && n < row.quantity) {
        row.quantity -= n;
        row.updatedAt = new Date().toISOString();
        row = { ...row, id: uid("item"), quantity: n, sourceItemId: id };
        d.items.push(row);
        const itemId = row.id;
        d.itemTags.push(
          ...d.itemTags
            .filter((x) => x.itemId === id)
            .map((x) => ({ ...x, itemId })),
        );
        d.itemAttributes.push(
          ...d.itemAttributes
            .filter((x) => x.itemId === id)
            .map((x) => ({ ...x, itemId, id: uid("iav") })),
        );
      }
      Object.assign(row, fields, { updatedAt: new Date().toISOString() });
    }
  });
}
export function mergeTarget(d: Inventory, row: Item) {
  const parent = d.items.find((i) => i.id === row.sourceItemId && current(i));
  if (!parent) return null;
  const signature = (i: Item) =>
    JSON.stringify([
      i.systemId,
      i.categoryId,
      i.name,
      i.description,
      i.avatar,
      d.itemTags
        .filter((x) => x.itemId === i.id)
        .map((x) => x.tagId)
        .sort(),
      d.itemAttributes
        .filter((x) => x.itemId === i.id)
        .map((x) => JSON.stringify([x.attributeId, x.value]))
        .sort(),
    ]);
  return signature(parent) === signature(row) ? parent : null;
}
export function changeRecords(
  ids: Set<string>,
  area: string,
  action: string,
  merge = false,
  replacements: Record<string, string | null> = {},
  values: Supplements = {},
) {
  updateDB(
    (d) => {
      const rows = d.items.filter(
        (i) =>
          ids.has(i.id) &&
          (area === "trash" ? i.deletedAt : i.archivedAt && !i.deletedAt),
      );
      if (rows.length !== ids.size) throw Error("记录已变化，请重新选择");
      if (action === "purge" && area === "trash") return removeItems(d, ids);
      for (const row of rows) {
        if (action === "restore" && Object.hasOwn(replacements, row.id))
          row.categoryId = replacements[row.id] || null;
        if (action === "restore" && !(area === "trash" && row.archivedAt))
          supplement(d, row, values);
        if (action === "delete") row.deletedAt = new Date().toISOString();
        else if (area === "trash") row.deletedAt = null;
        else {
          const parent = merge && mergeTarget(d, row);
          if (parent) {
            parent.quantity += row.quantity;
            parent.updatedAt = new Date().toISOString();
            removeItems(d, new Set([row.id]));
          } else Object.assign(row, lifecycleFields, { status: 0 });
        }
        row.updatedAt = new Date().toISOString();
      }
    },
    action === "restore" ? undefined : "清理记录前",
  );
}
