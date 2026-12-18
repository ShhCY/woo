import { current, lifecycleFields } from "../core/lifecycle.js";
import { db, updateDB } from "../core/database.js";
import { touch } from "../core/model.js";
import { getApplicableAttributes } from "../core/query.js";
import { now } from "../utils/date.js";
import { uid } from "../utils/id.js";

export function removeItems(draft, ids) {
  draft.items = draft.items.filter((i) => !ids.has(i.id));
  draft.itemTags = draft.itemTags.filter((t) => !ids.has(t.itemId));
  draft.itemAttributes = draft.itemAttributes.filter((a) => !ids.has(a.itemId));
}
export function deleteItem(itemId) {
  updateDB((draft) => {
    draft.items.find((i) => i.id === itemId).deletedAt = now();
  }, "移入回收站前");
}
export function findDuplicates(systemId, itemId, text) {
  const normalize = (text) => text.trim().toLowerCase();
  const name = normalize(text);
  return name && systemId
    ? db.items
        .filter(current)
        .filter(
          (other) => other.systemId === systemId && other.id !== itemId && normalize(other.name) === name,
        )
    : [];
}
export const attributeSignature = (values) =>
  JSON.stringify(
    Object.entries(values)
      .filter(([, v]) => v != null && String(v) !== "")
      .map(([k, v]) => [k, Array.isArray(v) ? [...v].sort() : String(v)])
      .sort(([a], [b]) => a.localeCompare(b)),
  );
export function saveItem(itemId, data, tagIds, values) {
  const attributes = getApplicableAttributes(data.systemId, data.categoryId);
  return updateDB((draft) => {
    const item = draft.items.find((i) => i.id === itemId);
    const initialSystemId = item?.systemId;
    const { systemId } = data;
    let savedItem;
    if (itemId) {
      Object.assign(item, data);
      touch(item);
      savedItem = item;
    } else {
      savedItem = { ...lifecycleFields, id: uid("item"), ...data, createdAt: now(), updatedAt: now() };
      draft.items.push(savedItem);
    }

    draft.itemTags = draft.itemTags.filter((x) => x.itemId !== savedItem.id);
    for (const tagId of tagIds) draft.itemTags.push({ itemId: savedItem.id, tagId });
    // 同系统编辑时保留批量移动前的分类专属属性。
    const editable = new Set(attributes.map((a) => a.id));
    draft.itemAttributes = draft.itemAttributes.filter(
      (x) => x.itemId !== savedItem.id || (systemId === initialSystemId && !editable.has(x.attributeId)),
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
