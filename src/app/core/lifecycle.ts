import { dequal } from "dequal";
export const reasonName = (value: string | null) =>
  value === "消耗完毕" ? "耗尽" : (value ?? "");
export const reasons = ["丢弃", "出售", "赠送", "耗尽", "遗失", "退货", "其他"];
export const current = (item: Item) => !item.archivedAt && !item.deletedAt;
export const lifecycleFields = {
  archivedAt: null,
  archiveReason: null,
  archiveNote: null,
  sourceItemId: null,
  deletedAt: null,
};
export function difference(before: Inventory, after: Inventory) {
  const changes = [];
  for (const [key, label] of Object.entries({
    items: "物品",
    systems: "系统",
    categories: "分类",
    tagDefinitions: "标签",
    attributeDefinitions: "属性",
    itemTags: "标签关联",
    itemAttributes: "属性值",
  })) {
    const map = (rows: { id?: string; itemId?: string; tagId?: string }[]) =>
      new Map(
        rows.map((row) => [
          row.id ?? JSON.stringify([row.itemId, row.tagId]),
          row,
        ]),
      );
    const a = map(before[key as Collection]),
      b = map(after[key as Collection]);
    const added = [...b.keys()].filter((id) => !a.has(id)).length,
      removed = [...a.keys()].filter((id) => !b.has(id)).length;
    const changed = [...b.keys()].filter(
      (id) => a.has(id) && !dequal(a.get(id), b.get(id)),
    ).length;
    if (added || removed || changed)
      changes.push(
        label + " 新增 " + added + "、修改 " + changed + "、移除 " + removed,
      );
  }
  return changes.join("\n") || "内容相同";
}
