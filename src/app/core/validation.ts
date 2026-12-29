import { z } from "zod";
import { inventory } from "../../schema.ts";
import { reasons, reasonName } from "./lifecycle.ts";
import { DATA_VERSION } from "../config.ts";

const numeric = z.union([
  z.number(),
  z
    .string()
    .regex(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/)
    .refine((v) => Number.isFinite(Number(v))),
]);
const calendarDate = z.iso.date();

export function validateAttributeValue(attr: Attribute, value: Value) {
  // Validate without rewriting the stored representation of a V2 value.
  if (value === null && !attr.required) return "";
  switch (attr.dataType) {
    case "NUMBER":
      return numeric.safeParse(value).success ? "" : "请输入有效数字";
    case "DATE":
      return calendarDate.safeParse(value).success ? "" : "请输入有效日期";
    case "BOOLEAN":
      return typeof value === "boolean" || value === "true" || value === "false"
        ? ""
        : "请选择是或否";
    case "TEXT":
      return typeof value === "string" ? "" : "请输入文本";
    case "SELECT":
      return typeof value === "string" && attr.options?.includes(value)
        ? ""
        : "请选择有效选项";
    case "MULTI_SELECT":
      if (!Array.isArray(value)) return "需要多个枚举值";
      return value.every((x) => attr.options?.includes(x))
        ? ""
        : "包含无效选项";
    default:
      return "未知属性类型";
  }
}

export function validateImportedDB(input: unknown): input is Inventory {
  if (
    !input ||
    typeof input !== "object" ||
    !("version" in input) ||
    input.version !== DATA_VERSION
  )
    throw Error("仅支持 V2 数据格式");
  const parsed = inventory.safeParse(input);
  if (!parsed.success)
    throw Error(
      "库存字段不符合 V2 格式：" +
        parsed.error.issues[0].path
          .join(".")
          .replace(".quantity", ".数量")
          .replace(".status", ".状态"),
    );
  const data: Inventory = parsed.data;
  const arrays = [
    "systems",
    "categories",
    "items",
    "tagDefinitions",
    "itemTags",
    "attributeDefinitions",
    "itemAttributes",
  ] as const;
  for (const key of arrays.filter((k) => k !== "itemTags")) {
    const seen = new Set();
    for (const row of data[key]) {
      if (!row || typeof row.id !== "string" || !row.id || seen.has(row.id))
        throw Error(key + " 存在空或重复 ID");
      seen.add(row.id);
    }
  }
  const categories = new Map(data.categories.map((c) => [c.id, c]));
  for (const c of data.categories) {
    const visited = new Set([c.id]);
    let node: Category | undefined = c;
    while (node.parentId) {
      node = categories.get(node.parentId);
      if (!node || node.systemId !== c.systemId || visited.has(node.id))
        throw Error("分类层级无效：" + c.name);
      visited.add(node.id);
    }
  }
  for (const key of [
    "systems",
    "categories",
    "items",
    "tagDefinitions",
    "attributeDefinitions",
  ] as const)
    if (
      data[key].some((row) => typeof row.name !== "string" || !row.name.trim())
    )
      throw Error(key + " 存在无效名称");
  for (const item of data.items) {
    for (const key of [
      "archivedAt",
      "deletedAt",
      "sourceItemId",
      "archiveNote",
      "archiveReason",
    ])
      if (
        item[key as keyof Item] !== null &&
        typeof item[key as keyof Item] !== "string"
      )
        throw Error("记录字段无效：" + key);
    if (item.sourceItemId === item.id) throw Error("归档来源不能指向自身");

    if (
      item.categoryId !== null &&
      (categories.has(item.categoryId) ||
        (!item.archivedAt && !item.deletedAt)) &&
      categories.get(item.categoryId)?.systemId !== item.systemId
    )
      throw Error("物品分类与系统不符：" + item.name);
    for (const date of [item.archivedAt, item.deletedAt])
      if (
        date != null &&
        (typeof date !== "string" || !Number.isFinite(Date.parse(date)))
      )
        throw Error("记录日期无效：" + item.name);
    if (item.archivedAt && !reasons.includes(reasonName(item.archiveReason)))
      throw Error("归档原因无效：" + item.name);
    if (
      !item.archivedAt &&
      (item.archiveReason || item.archiveNote || item.sourceItemId)
    )
      throw Error("当前物品含归档信息：" + item.name);
  }
  const ids = (key: Exclude<Collection, "itemTags">) =>
    new Set(data[key].map((x) => x.id));
  const systemIds = ids("systems");
  const categoryIds = ids("categories");
  const itemIds = ids("items");
  const tagIds = ids("tagDefinitions");
  const attributeIds = ids("attributeDefinitions");

  if (data.categories.some((x) => !systemIds.has(x.systemId)))
    throw new Error("存在无效的分类系统引用");
  if (data.categories.some((x) => x.parentId && !categoryIds.has(x.parentId)))
    throw new Error("存在无效的父分类引用");
  if (data.items.some((x) => !systemIds.has(x.systemId)))
    throw new Error("存在无效的物品系统引用");
  if (
    data.items.some(
      (x) =>
        !x.archivedAt &&
        !x.deletedAt &&
        x.categoryId !== null &&
        !categoryIds.has(x.categoryId),
    )
  )
    throw new Error("存在无效的物品分类引用");
  if (data.itemTags.some((x) => !itemIds.has(x.itemId) || !tagIds.has(x.tagId)))
    throw new Error("存在无效的物品标签关联");
  if (
    data.itemAttributes.some(
      (x) => !itemIds.has(x.itemId) || !attributeIds.has(x.attributeId),
    )
  )
    throw new Error("存在无效的物品属性关联");
  const defs = new Map(data.attributeDefinitions.map((a) => [a.id, a]));
  for (const a of defs.values()) {
    if (
      !["TEXT", "BOOLEAN", "NUMBER", "DATE", "SELECT", "MULTI_SELECT"].includes(
        a.dataType,
      )
    )
      throw Error("未知属性类型：" + a.name);
    if (
      (a.systemId && !systemIds.has(a.systemId)) ||
      (a.categoryId && categories.get(a.categoryId)?.systemId !== a.systemId)
    )
      throw Error("属性适用范围无效：" + a.name);
    if (
      ["SELECT", "MULTI_SELECT"].includes(a.dataType) &&
      (!Array.isArray(a.options) ||
        !a.options.length ||
        new Set(a.options).size !== a.options.length)
    )
      throw Error("枚举选项无效：" + a.name);
  }
  const links = new Set<string>();
  for (const { itemId, tagId } of data.itemTags) {
    const pair = JSON.stringify([itemId, tagId]);
    if (links.has(pair)) throw Error("物品标签关联重复，请检查导入数据");
    links.add(pair);
  }
  const pairs = new Set();
  for (const row of data.itemAttributes) {
    const key = JSON.stringify([row.itemId, row.attributeId]);
    if (pairs.has(key))
      throw Error("同一物品有多个相同属性值，请选择要保留的值");
    pairs.add(key);
    const attr = defs.get(row.attributeId)!,
      error = validateAttributeValue(attr, row.value);
    if (error) {
      const item = data.items.find((i) => i.id === row.itemId);
      throw Error(
        (item?.name ?? row.itemId) + " · " + attr.name + "：" + error,
      );
    }
  }
  return true;
}
