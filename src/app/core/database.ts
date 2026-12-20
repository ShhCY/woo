import { pinia } from "../../pinia.ts";
import { defineStore } from "pinia";
import { shallowReactive, ref } from "vue";
import {
  readRaw,
  persist,
  backupDay,
  markBackup,
} from "../repositories/inventory.ts";
import { DEFAULT_DB, deepClone } from "./model.ts";
import { validateImportedDB } from "./validation.ts";

import { snapshot } from "../repositories/backups.ts";
export let loadWarning = "";
let loadedRaw: string | null = null;
function loadDB(): Inventory {
  try {
    const raw = readRaw();
    loadedRaw = raw;
    if (raw === null) {
      const initial = deepClone(DEFAULT_DB);
      persist(initial);
      loadedRaw = JSON.stringify(initial);
      return initial;
    }
    const next: unknown = JSON.parse(raw);
    if (!validateImportedDB(next)) throw Error("无效库存");
    return next;
  } catch (error) {
    console.error(error);
    loadWarning =
      "读取本地库存失败：" +
      (error instanceof Error ? error.message : String(error)) +
      "。已暂停写入，可在本地数据页导出原文或恢复有效备份。";
    return deepClone(DEFAULT_DB);
  }
}
export const inventoryStore = defineStore("inventory", () => ({
  data: shallowReactive(loadDB()),
  warning: ref(loadWarning),
}))(pinia);
export const db = inventoryStore.data;
export function requireLatestLocal() {
  if (readRaw() !== loadedRaw)
    throw Error("库存已在其他窗口更新，请刷新后重试。");
}

// 先持久化，再更新导出的实时绑定。写入失败时保留上次成功保存的状态。
export function replaceDB(next: Inventory, reason?: string) {
  if (
    loadWarning &&
    !["恢复备份前", "导入覆盖前", "下载覆盖前", "重置库存前"].includes(
      reason ?? "",
    )
  )
    throw Error("原库存读取失败，请在本地数据中导入或恢复有效备份。");

  validateImportedDB(next);
  const previous = readRaw();
  requireLatestLocal();
  if (previous !== null) {
    const day = new Date().toLocaleDateString("sv-SE");
    if (backupDay() !== day) {
      snapshot(previous, "每日首次修改前", "daily");
      markBackup(day);
    }
    if (
      reason ||
      (
        [
          "systems",
          "categories",
          "tagDefinitions",
          "attributeDefinitions",
        ] as const
      ).some((key) => next[key].length < db[key].length)
    )
      snapshot(previous, reason || "删除配置前");
  }
  persist(next);
  loadedRaw = JSON.stringify(next);
  if (JSON.stringify(Object.keys(db)) !== JSON.stringify(Object.keys(next)))
    for (const key of Object.keys(db)) Reflect.deleteProperty(db, key);
  for (const [key, value] of Object.entries(next))
    if (key !== "__proto__") Reflect.set(db, key, value);
  inventoryStore.warning = "";
  loadWarning = "";
}
export function updateDB<T>(change: (draft: Inventory) => T, reason?: string) {
  const draft = deepClone(db);
  const result = change(draft);
  replaceDB(draft, reason);
  return result;
}
