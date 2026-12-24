import { uid } from "../utils/id.ts";

import { ref } from "vue";
export const backupWarning = ref("");
const prefix = "woo_backup_pending_";
let connection: Promise<IDBDatabase> | null = null;
function openStore() {
  return (connection ||= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("woo_backups", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("snapshots", { keyPath: "id" });
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        connection = null;
      };
      db.onclose = () => {
        connection = null;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    connection = null;
    throw error;
  }));
}
async function transaction<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T> | void,
) {
  const db = await openStore();
  return new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction("snapshots", mode);
    const request = action(tx.objectStore("snapshots"));
    tx.oncomplete = () => resolve(request?.result);
    tx.onabort = () => reject(tx.error);
  });
}
async function persist(entry: Backup) {
  await transaction("readwrite", (store) => {
    const request = store.getAll();
    request.onsuccess = () => {
      if (request.result.some((row) => row.id === entry.id)) return;
      const group = request.result
        .filter((row) => row.kind === entry.kind)
        .sort((a, b) => b.time - a.time);
      if (entry.kind !== "manual" && group.some((row) => row.raw === entry.raw))
        return;
      store.put(entry);
      const limit = { daily: 7, safety: 5, manual: 0 }[entry.kind];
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
export function snapshot(
  data: Inventory | string,
  reason: string,
  kind: Backup["kind"] = "safety",
) {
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
    throw Error(
      "备份暂存失败，操作已中止：" +
        (error instanceof Error ? error.message : String(error)),
    );
  }
  if (typeof indexedDB !== "undefined")
    persist(entry).catch(() => {
      backupWarning.value = "备份已暂存，尚未写入备份库。请在本地数据页重试。";
    });
}
export async function backups() {
  for (const key of Object.keys(localStorage).filter((key) =>
    key.startsWith(prefix),
  )) {
    const raw = localStorage.getItem(key);
    if (raw) await persist(JSON.parse(raw));
  }
  const rows = (await transaction<Backup[]>("readonly", (store) =>
    store.getAll(),
  ))!.sort((a, b) => b.time - a.time);
  backupWarning.value = "";
  return rows;
}
export const forgetBackup = (id: string) =>
  transaction("readwrite", (store) => store.delete(id));
