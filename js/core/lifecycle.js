export const reasons = ["丢弃", "出售", "赠送", "消耗完毕", "遗失", "退货", "其他"];
export const current = (item) => !item.archivedAt && !item.deletedAt;
export const lifecycleFields = {
  archivedAt: null,
  archiveReason: null,
  archiveNote: null,
  sourceItemId: null,
  deletedAt: null,
};
export function migrate(data) {
  if (data?.version !== 1) return data;
  return { ...data, version: 2, items: data.items.map((item) => ({ ...item, ...lifecycleFields })) };
}
export function difference(before, after) {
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
    const map = (rows) =>
      new Map(rows.map((row) => [row.id ?? JSON.stringify([row.itemId, row.tagId]), JSON.stringify(row)]));
    const a = map(before[key]),
      b = map(after[key]);
    const added = [...b.keys()].filter((id) => !a.has(id)).length,
      removed = [...a.keys()].filter((id) => !b.has(id)).length;
    const changed = [...b.keys()].filter((id) => a.has(id) && a.get(id) !== b.get(id)).length;
    if (added || removed || changed)
      changes.push(label + " 新增 " + added + "、修改 " + changed + "、移除 " + removed);
  }
  return changes.join("\n") || "内容相同";
}
