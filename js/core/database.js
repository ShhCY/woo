import { STORAGE_KEY } from "../config.js";
import { DEFAULT_DB, deepClone } from "./model.js";
import { validateImportedDB } from "./validation.js";
import { writeJSON } from "../utils/storage.js";

import { snapshot } from "./backups.js";
import { migrate } from "./lifecycle.js";
export let loadWarning = "";
let loadedRaw;
function loadDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    loadedRaw = raw;
    if (!raw) {
      const initial = deepClone(DEFAULT_DB);
      writeJSON(STORAGE_KEY, initial);
      loadedRaw = JSON.stringify(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    const next = migrate(parsed);
    validateImportedDB(next);
    if (next !== parsed) {
      snapshot(raw, "V1 升级原始数据", "migration");
      writeJSON(STORAGE_KEY, next);
      loadedRaw = JSON.stringify(next);
    }
    return next;
  } catch (error) {
    console.error(error);
    loadWarning =
      "读取本地库存失败：" + error.message + "。已暂停写入，可在本地数据页导出原文或恢复有效备份。";
    return deepClone(DEFAULT_DB);
  }
}
export let db = loadDB();
export function requireLatestLocal() {
  if (localStorage.getItem(STORAGE_KEY) !== loadedRaw) throw Error("库存已在其他窗口更新，请刷新后重试。");
}

// 先持久化，再更新导出的实时绑定。写入失败时保留上次成功保存的状态。
export function replaceDB(next, reason) {
  if (loadWarning && !["恢复备份前", "导入覆盖前", "下载覆盖前", "重置库存前"].includes(reason))
    throw Error("原库存读取失败，请在本地数据中导入或恢复有效备份。");
  next = migrate(next);
  validateImportedDB(next);
  const previous = localStorage.getItem(STORAGE_KEY);
  requireLatestLocal();
  if (previous) {
    const day = new Date().toLocaleDateString("sv-SE");
    if (localStorage.getItem("wuji_backup_day") !== day) {
      snapshot(previous, "每日首次修改前", "daily");
      localStorage.setItem("wuji_backup_day", day);
    }
    if (
      reason ||
      ["systems", "categories", "tagDefinitions", "attributeDefinitions"].some(
        (key) => next[key].length < db[key].length,
      )
    )
      snapshot(previous, reason || "删除配置前");
  }
  writeJSON(STORAGE_KEY, next);
  loadedRaw = JSON.stringify(next);
  db = next;
  loadWarning = "";
}
export function updateDB(change, reason) {
  const draft = deepClone(db);
  const result = change(draft);
  replaceDB(draft, reason);
  return result;
}
