import { db } from "./database.js";
import { compareOrder } from "./model.js";

const findById = (list, id) => list.find((x) => x.id === id);
export const getSystem = (id) => findById(db.systems, id);
export const getCategory = (id) => findById(db.categories, id);
export const getItem = (id) => findById(db.items, id);
export const getTag = (id) => findById(db.tagDefinitions, id);
export const getAttribute = (id) => findById(db.attributeDefinitions, id);

function getCategoryChildren(id) {
  return db.categories.filter((c) => c.parentId === id).sort(compareOrder);
}
export function getDescendantCategoryIds(id) {
  const result = [id];
  const visit = (parentId) => {
    getCategoryChildren(parentId).forEach((child) => {
      result.push(child.id);
      visit(child.id);
    });
  };
  visit(id);
  return result;
}
export function getCategoryPath(id) {
  const names = [];
  let current = getCategory(id);
  while (current) {
    names.unshift(current.name);
    current = current.parentId ? getCategory(current.parentId) : null;
  }
  return names.join(" / ");
}
export function getItemTags(itemId) {
  return db.itemTags
    .filter((x) => x.itemId === itemId)
    .map((x) => getTag(x.tagId))
    .filter(Boolean);
}
export function getItemAttributes(itemId) {
  return db.itemAttributes.filter((x) => x.itemId === itemId);
}
export function getAttributeValue(itemId, attributeId) {
  const value = db.itemAttributes.find((x) => x.itemId === itemId && x.attributeId === attributeId);
  return value ? value.value : "";
}
export function getApplicableAttributes(systemId, categoryId) {
  const categoryIds = categoryId ? getDescendantCategoryIds(categoryId) : [];
  return db.attributeDefinitions
    .filter((a) => {
      if (a.systemId && a.systemId !== systemId) return false;
      if (a.categoryId && !categoryIds.includes(a.categoryId)) return false;
      return true;
    })
    .sort(compareOrder);
}
export function expandParents(id, expanded) {
  for (let c = getCategory(id); c?.parentId; c = getCategory(c.parentId)) expanded.add(c.parentId);
}

// 选择、管理和筛选共享行结构，各自维护选中项及展开状态。
