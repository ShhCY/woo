import { db } from "./database.ts";
import { compareOrder } from "./model.ts";

const findById = <T extends { id: string }>(list: T[], id: unknown) =>
  list.find((x) => x.id === id);
export const getSystem = (id: unknown) => findById(db.systems, id);
export const getCategory = (id: unknown) => findById(db.categories, id);
export const getItem = (id: unknown) => findById(db.items, id);
export const getTag = (id: unknown) => findById(db.tagDefinitions, id);
export const getAttribute = (id: unknown) =>
  findById(db.attributeDefinitions, id);

function getCategoryChildren(id: string) {
  return db.categories.filter((c) => c.parentId === id).sort(compareOrder);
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
  return db.itemTags
    .filter((x) => x.itemId === itemId)
    .map((x) => getTag(x.tagId))
    .filter((t) => !!t);
}
export function getItemAttributes(itemId: string) {
  return db.itemAttributes.filter((x) => x.itemId === itemId);
}
export function getAttributeValue(itemId: string, attributeId: string) {
  const value = db.itemAttributes.find(
    (x) => x.itemId === itemId && x.attributeId === attributeId,
  );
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

// 选择、管理和筛选共享行结构，各自维护选中项及展开状态。
