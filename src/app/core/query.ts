import { db } from "./database.ts";
import { compareOrder } from "./model.ts";

import { computed } from "vue";
function byId<T extends { id: string }>(rows: () => T[]) {
  const index = computed(() => new Map(rows().map((row) => [row.id, row])));
  return (id: unknown) =>
    typeof id === "string" ? index.value.get(id) : undefined;
}
function grouped<T, K>(rows: () => T[], key: (row: T) => K) {
  return computed(() => {
    const groups = new Map<K, T[]>();
    for (const row of rows()) {
      const id = key(row);
      const group = groups.get(id);
      if (group) group.push(row);
      else groups.set(id, [row]);
    }
    return groups;
  });
}
export const getSystem = byId(() => db.systems);
export const getCategory = byId(() => db.categories);
export const getItem = byId(() => db.items);
export const getTag = byId(() => db.tagDefinitions);
export const getAttribute = byId(() => db.attributeDefinitions);
const children = grouped(
  () => db.categories,
  (row) => row.parentId,
);
const tags = grouped(
  () => db.itemTags,
  (row) => row.itemId,
);
const attributes = grouped(
  () => db.itemAttributes,
  (row) => row.itemId,
);
export function getCategoryChildren(id: string | null) {
  return children.value.get(id)?.slice().sort(compareOrder) ?? [];
}
export function getDescendantCategoryIds(id: string) {
  const result = [id];
  const visit = (parentId: string) => {
    getCategoryChildren(parentId).forEach((child) => {
      result.push(child.id);
      visit(child.id);
    });
  };
  visit(id);
  return result;
}
export function getCategoryPath(id: string | null) {
  const names = [];
  let current = getCategory(id);
  while (current) {
    names.unshift(current.name);
    current = current.parentId ? getCategory(current.parentId) : undefined;
  }
  return names.join(" / ");
}
export function getItemTags(itemId: string) {
  return (tags.value.get(itemId) ?? [])
    .map((x) => getTag(x.tagId))
    .filter((t) => !!t);
}
export function getItemAttributes(itemId: string) {
  return attributes.value.get(itemId)?.slice() ?? [];
}
export function getAttributeValue(itemId: string, attributeId: string) {
  const value = attributes.value
    .get(itemId)
    ?.find((x) => x.itemId === itemId && x.attributeId === attributeId);
  return value ? value.value : "";
}
export function getApplicableAttributes(
  systemId: string | null,
  categoryId: string | null,
) {
  const categoryIds = new Set<string>();
  for (let c = getCategory(categoryId); c; c = getCategory(c.parentId))
    categoryIds.add(c.id);
  return db.attributeDefinitions
    .filter((a) => {
      if (a.systemId && a.systemId !== systemId) return false;
      if (a.categoryId && !categoryIds.has(a.categoryId)) return false;
      return true;
    })
    .sort(compareOrder);
}
export function expandParents(id: string | null, expanded: Set<string>) {
  for (let c = getCategory(id); c?.parentId; c = getCategory(c.parentId))
    expanded.add(c.parentId);
}
