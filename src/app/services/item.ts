import { current, lifecycleFields } from "../core/lifecycle.ts";
import { db, updateDB } from "../core/database.ts";
import { touch } from "../core/model.ts";
import { getApplicableAttributes } from "../core/query.ts";
import { now } from "../utils/date.ts";
import { uid } from "../utils/id.ts";

export function removeItems(draft: Inventory, ids: Set<string>) {
  draft.items = draft.items.filter((i) => !ids.has(i.id));
  draft.itemTags = draft.itemTags.filter((t) => !ids.has(t.itemId));
  draft.itemAttributes = draft.itemAttributes.filter((a) => !ids.has(a.itemId));
}
export function deleteItem(itemId: string) {
  updateDB((draft) => {
    const row = draft.items.find((i) => i.id === itemId);
    if (!row) throw Error("物品不存在");
    row.deletedAt = row.updatedAt = now();
  }, "移入回收站前");
}
export function findDuplicates(
  systemId: string,
  itemId: string | null,
  text: string,
) {
  const normalize = (text: string) => text.trim().toLowerCase();
  const name = normalize(text);
  return name && systemId
    ? db.items
        .filter(current)
        .filter(
          (other) =>
            other.systemId === systemId &&
            other.id !== itemId &&
            normalize(other.name) === name,
        )
    : [];
}
export const attributeSignature = (values: Record<string, Value>) =>
  JSON.stringify(
    Object.entries(values)
      .filter(([, v]) => v != null && String(v) !== "")
      .map(
        ([k, v]) => [k, Array.isArray(v) ? [...v].sort() : String(v)] as const,
      )
      .sort(([a], [b]) => a.localeCompare(b)),
  );
export function saveItem(
  itemId: string | null,
  data: Fields<Item>,
  tagIds: string[],
  values: Record<string, Value>,
) {
  const attributes = getApplicableAttributes(data.systemId, data.categoryId);
  return updateDB((draft) => {
    const item = draft.items.find((i) => i.id === itemId);
    const initialSystemId = item?.systemId;
    const { systemId } = data;
    let savedItem: Item;
    if (itemId) {
      if (!item) throw Error("物品已不存在");
      Object.assign(item, data);
      touch(item);
      savedItem = item;
    } else {
      savedItem = {
        ...lifecycleFields,
        id: uid("item"),
        ...data,
        createdAt: now(),
        updatedAt: now(),
      };
      draft.items.push(savedItem);
    }

    draft.itemTags = draft.itemTags.filter((x) => x.itemId !== savedItem.id);
    for (const tagId of tagIds)
      draft.itemTags.push({ itemId: savedItem.id, tagId });
    // 同系统编辑时保留批量移动前的分类专属属性。
    const editable = new Set(attributes.map((a) => a.id));
    draft.itemAttributes = draft.itemAttributes.filter(
      (x) =>
        x.itemId !== savedItem.id ||
        (systemId === initialSystemId && !editable.has(x.attributeId)),
    );
    attributes.forEach((attr) => {
      const value = values[attr.id];
      if (value !== "" && value !== undefined && value !== null) {
        draft.itemAttributes.push({
          id: uid("iav"),
          itemId: savedItem.id,
          attributeId: attr.id,
          value,
        });
      }
    });
    return savedItem;
  });
}
