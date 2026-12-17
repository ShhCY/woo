import { DATA_VERSION } from "../config.js";

export function validateAttributeValue(attr, value) {
  if (attr.dataType === "NUMBER" && !Number.isFinite(Number(value))) return "请输入有效数字";
  if (attr.dataType === "DATE" && Number.isNaN(Date.parse(value))) return "请输入有效日期";
  if (attr.dataType === "SELECT" && !(attr.options || []).includes(value)) return "请选择有效选项";
  if (attr.dataType === "MULTI_SELECT") {
    const values = Array.isArray(value) ? value : [];
    if (values.some((x) => !(attr.options || []).includes(x))) return "包含无效选项";
  }
  return "";
}

export function validateImportedDB(data) {
  const arrays = [
    "systems",
    "categories",
    "items",
    "tagDefinitions",
    "itemTags",
    "attributeDefinitions",
    "itemAttributes",
  ];
  if (!data || data.version !== DATA_VERSION) throw new Error(`仅支持 V${DATA_VERSION} 数据格式`);
  arrays.forEach((key) => {
    if (!Array.isArray(data[key])) throw new Error(`数据字段 ${key} 不正确`);
  });

  const ids = (key) => new Set(data[key].map((x) => x.id));
  const systemIds = ids("systems");
  const categoryIds = ids("categories");
  const itemIds = ids("items");
  const tagIds = ids("tagDefinitions");
  const attributeIds = ids("attributeDefinitions");

  if (data.categories.some((x) => !systemIds.has(x.systemId))) throw new Error("存在无效的分类系统引用");
  if (data.categories.some((x) => x.parentId && !categoryIds.has(x.parentId)))
    throw new Error("存在无效的父分类引用");
  if (data.items.some((x) => !systemIds.has(x.systemId))) throw new Error("存在无效的物品系统引用");
  if (data.items.some((x) => !categoryIds.has(x.categoryId))) throw new Error("存在无效的物品分类引用");
  if (data.itemTags.some((x) => !itemIds.has(x.itemId) || !tagIds.has(x.tagId)))
    throw new Error("存在无效的物品标签关联");
  if (data.itemAttributes.some((x) => !itemIds.has(x.itemId) || !attributeIds.has(x.attributeId)))
    throw new Error("存在无效的物品属性关联");
  return true;
}
