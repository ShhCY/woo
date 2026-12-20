import { DATA_VERSION } from "../config.ts";
import { now } from "../utils/date.ts";

import { lifecycleFields } from "./lifecycle.ts";
export const DEFAULT_DB: Inventory = {
  version: DATA_VERSION,
  systems: [
    {
      id: "sys-home",
      name: "家具家电",
      description: "家具、家电及家居设备",
      order: 1,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "sys-digital",
      name: "数码设备",
      description: "电脑、手机及数码配件",
      order: 2,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "sys-daily",
      name: "日用物品",
      description: "日常生活用品",
      order: 3,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "sys-clothes",
      name: "衣物配饰",
      description: "衣物、鞋帽及配饰",
      order: 4,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "sys-other",
      name: "其他",
      description: "其他物品",
      order: 5,
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  categories: [
    {
      id: "cat-furniture",
      systemId: "sys-home",
      parentId: null,
      name: "家具",
      description: "",
      order: 1,
    },
    {
      id: "cat-sofa",
      systemId: "sys-home",
      parentId: "cat-furniture",
      name: "沙发",
      description: "",
      order: 1,
    },
    {
      id: "cat-appliance",
      systemId: "sys-home",
      parentId: null,
      name: "家电",
      description: "",
      order: 2,
    },
    {
      id: "cat-computer",
      systemId: "sys-digital",
      parentId: null,
      name: "电脑设备",
      description: "",
      order: 1,
    },
    {
      id: "cat-phone",
      systemId: "sys-digital",
      parentId: null,
      name: "手机设备",
      description: "",
      order: 2,
    },
    {
      id: "cat-accessory",
      systemId: "sys-digital",
      parentId: null,
      name: "数码配件",
      description: "",
      order: 3,
    },
    {
      id: "cat-clean",
      systemId: "sys-daily",
      parentId: null,
      name: "清洁用品",
      description: "",
      order: 1,
    },
    {
      id: "cat-clothes",
      systemId: "sys-clothes",
      parentId: null,
      name: "上衣",
      description: "",
      order: 1,
    },
  ],
  items: [
    {
      ...lifecycleFields,
      id: "item-1",
      systemId: "sys-digital",
      categoryId: "cat-computer",
      name: "MacBook Pro",
      quantity: 1,
      status: 0,
      description: "日常开发使用",
      createdAt: now(),
      updatedAt: now(),
    },
    {
      ...lifecycleFields,
      id: "item-2",
      systemId: "sys-digital",
      categoryId: "cat-phone",
      name: "iPhone",
      quantity: 1,
      status: 0,
      description: "",
      createdAt: now(),
      updatedAt: now(),
    },
    {
      ...lifecycleFields,
      id: "item-3",
      systemId: "sys-home",
      categoryId: "cat-sofa",
      name: "客厅沙发",
      quantity: 1,
      status: 4,
      description: "",
      createdAt: now(),
      updatedAt: now(),
    },
    {
      ...lifecycleFields,
      id: "item-4",
      systemId: "sys-daily",
      categoryId: "cat-clean",
      name: "洗衣液",
      quantity: 2,
      status: 1,
      description: "需要补充",
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  tagDefinitions: [
    { id: "tag-important", name: "重要", color: "#e7a23b", createdAt: now() },
    { id: "tag-work", name: "工作使用", color: "#6384df", createdAt: now() },
    { id: "tag-home", name: "家用", color: "#35a77a", createdAt: now() },
  ],
  itemTags: [
    { itemId: "item-1", tagId: "tag-important" },
    { itemId: "item-1", tagId: "tag-work" },
    { itemId: "item-3", tagId: "tag-home" },
  ],
  attributeDefinitions: [
    {
      id: "attr-brand",
      name: "品牌",
      dataType: "TEXT",
      systemId: null,
      categoryId: null,
      required: false,
      description: "物品品牌",
      options: [],
      order: 1,
    },
    {
      id: "attr-buy-date",
      name: "购买日期",
      dataType: "DATE",
      systemId: null,
      categoryId: null,
      required: false,
      description: "",
      options: [],
      order: 2,
    },
    {
      id: "attr-price",
      name: "购买价格",
      dataType: "NUMBER",
      systemId: null,
      categoryId: null,
      required: false,
      description: "购买时的价格",
      options: [],
      order: 3,
    },
    {
      id: "attr-condition",
      name: "使用情况",
      dataType: "SELECT",
      systemId: null,
      categoryId: null,
      required: false,
      description: "",
      options: ["全新", "良好", "一般", "较差"],
      order: 4,
    },
  ],
  itemAttributes: [],
};

export function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}
export function orderOf(row: Ordered) {
  const value = Number(row?.order);
  return Number.isSafeInteger(value) ? value : 0;
}
export function compareOrder(a: Ordered, b: Ordered) {
  return orderOf(a) - orderOf(b);
}
export function nextOrder(rows: Ordered[]) {
  return rows.reduce((max, row) => Math.max(max, orderOf(row)), 0) + 1;
}
export function touch(entity: { updatedAt?: string }) {
  entity.updatedAt = now();
}
