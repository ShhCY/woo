import { uid } from "../utils/id.js";

const prefix = "wuji_backup_pending_";
let connection;
function openStore() {
  return (connection ||= new Promise((resolve, reject) => {
    const request = indexedDB.open("wuji_backups", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("snapshots", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    connection = null;
    throw error;
  }));
}
async function transaction(mode, action) {
  const db = await openStore();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("snapshots", mode);
    const request = action(tx.objectStore("snapshots"));
    tx.oncomplete = () => resolve(request?.result);
    tx.onabort = () => reject(tx.error);
  });
}
async function persist(entry) {
  await transaction("readwrite", (store) => {
    const request = store.getAll();
    request.onsuccess = () => {
      if (request.result.some((row) => row.id === entry.id)) return;
      const group = request.result.filter((row) => row.kind === entry.kind).sort((a, b) => b.time - a.time);
      if (entry.kind !== "manual" && group.some((row) => row.raw === entry.raw)) return;
      store.put(entry);
      const limit = { daily: 7, safety: 5 }[entry.kind];
      if (limit)
        [entry, ...group]
          .sort((a, b) => b.time - a.time)
          .slice(limit)
          .forEach((row) => store.delete(row.id));
    };
  });
  localStorage.removeItem(prefix + entry.id);
}
// 库存写入是同步操作。先持久保存原文，IndexedDB 事务完成后才释放暂存副本。
export function snapshot(data, reason, kind = "safety") {
  const entry = {
    id: uid("backup"),
    time: Date.now(),
    reason,
    kind,
    raw: typeof data === "string" ? data : JSON.stringify(data),
  };
  try {
    localStorage.setItem(prefix + entry.id, JSON.stringify(entry));
  } catch (error) {
    throw Error("备份暂存失败，操作已中止：" + error.message);
  }
  if (typeof indexedDB !== "undefined") persist(entry).catch(() => {});
}
export async function backups() {
  for (const key of Object.keys(localStorage).filter((key) => key.startsWith(prefix))) {
    const raw = localStorage.getItem(key);
    if (raw) await persist(JSON.parse(raw));
  }
  return (await transaction("readonly", (store) => store.getAll())).sort((a, b) => b.time - a.time);
}
export const forgetBackup = (id) => transaction("readwrite", (store) => store.delete(id));
