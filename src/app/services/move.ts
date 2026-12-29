import { db, updateDB } from "../core/database.ts";
import { current } from "../core/lifecycle.ts";
import {
  getCategory,
  getSystem,
  getApplicableAttributes,
  getAttributeValue,
  getItem,
} from "../core/query.ts";
import { touch } from "../core/model.ts";
import { validateAttributeValue } from "../core/validation.ts";
import { uid } from "../utils/id.ts";
import { isEmptyAttribute } from "../utils/format.ts";
export type Supplements = Record<string, Record<string, Value>>;
export function missingFields(item: Item, category: string | null) {
  return getApplicableAttributes(item.systemId, category).filter(
    (a) => a.required && isEmptyAttribute(getAttributeValue(item.id, a.id)),
  );
}
export function supplement(d: Inventory, item: Item, values: Supplements) {
  for (const a of missingFields(item, item.categoryId)) {
    const value = values[item.id]?.[a.id];
    if (isEmptyAttribute(value))
      throw Error(item.name + "：请填写必填属性「" + a.name + "」");
    const error = validateAttributeValue(a, value);
    if (error) throw Error(a.name + "：" + error);
    const existing = d.itemAttributes.find(
      (x) => x.itemId === item.id && x.attributeId === a.id,
    );
    if (existing) existing.value = value;
    else
      d.itemAttributes.push({
        id: uid("iav"),
        itemId: item.id,
        attributeId: a.id,
        value,
      });
  }
}
export function planMove(
  items: Item[],
  system: string,
  category: string | null,
) {
  if (
    !getSystem(system) ||
    (category !== null && getCategory(category)?.systemId !== system)
  )
    throw Error("请选择目标系统和分类");
  const required = getApplicableAttributes(system, category).filter(
    (a) => a.required,
  );
  const ids = new Set(items.map((i) => i.id));
  const normalize = (i: Item) => i.name.trim().toLowerCase();
  const names = new Set(
    db.items
      .filter(
        (i) =>
          i.systemId === system &&
          current(i) &&
          (!ids.has(i.id) || i.categoryId === category),
      )
      .map(normalize),
  );
  let duplicates = 0;
  const rows = items
    .filter((i) => i.systemId !== system || i.categoryId !== category)
    .map((item) => {
      const name = normalize(item);
      if (names.has(name)) duplicates++;
      names.add(name);
      return {
        item,
        fields: required.filter((a) =>
          isEmptyAttribute(getAttributeValue(item.id, a.id)),
        ),
      };
    });
  return { rows, duplicates };
}
export function moveItems(
  items: Item[],
  system: string,
  category: string | null,
  values: Supplements = {},
) {
  const { rows } = planMove(items, system, category);
  if (!rows.length) return 0;
  for (const { item, fields } of rows) {
    const latest = getItem(item.id);
    if (
      !latest ||
      !current(latest) ||
      latest.systemId !== item.systemId ||
      latest.categoryId !== item.categoryId ||
      latest.updatedAt !== item.updatedAt
    )
      throw Error("物品已变化，请重新选择");
    for (const a of fields) {
      const value = values[item.id]?.[a.id];
      if (isEmptyAttribute(value))
        throw Error(item.name + "：请填写必填属性「" + a.name + "」");
      const error = validateAttributeValue(a, value);
      if (error) throw Error(item.name + " · " + a.name + "：" + error);
    }
  }
  return updateDB((d) => {
    const targets = new Map(d.items.map((i) => [i.id, i]));
    const attributes = new Map(
      d.itemAttributes.map((a) => [
        JSON.stringify([a.itemId, a.attributeId]),
        a,
      ]),
    );
    for (const { item, fields } of rows) {
      const row = targets.get(item.id)!;
      for (const a of fields) {
        const value = values[item.id][a.id];
        const existing = attributes.get(JSON.stringify([item.id, a.id]));
        if (existing) existing.value = value;
        else
          d.itemAttributes.push({
            id: uid("iav"),
            itemId: item.id,
            attributeId: a.id,
            value,
          });
      }
      row.systemId = system;
      row.categoryId = category;
      touch(row);
    }
    return rows.length;
  }, "批量移动前");
}
