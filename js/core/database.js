import { STORAGE_KEY } from "../config.js";
import { DEFAULT_DB, deepClone } from "./model.js";
import { validateImportedDB } from "./validation.js";
import { writeJSON } from "../utils/storage.js";

export let loadWarning = "";
function loadDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = deepClone(DEFAULT_DB);
      writeJSON(STORAGE_KEY, initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    validateImportedDB(parsed);
    return parsed;
  } catch (error) {
    console.error(error);
    loadWarning = "读取本地数据失败，将使用初始化数据。原数据不会被主动覆盖，请先检查浏览器存储。";
    return deepClone(DEFAULT_DB);
  }
}
export let db = loadDB();

// 先持久化，再更新导出的实时绑定。写入失败时保留上次成功保存的状态。
export function replaceDB(next) {
  writeJSON(STORAGE_KEY, next);
  db = next;
}
export function updateDB(change) {
  const draft = deepClone(db);
  const result = change(draft);
  replaceDB(draft);
  return result;
}
