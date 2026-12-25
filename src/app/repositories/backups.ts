import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { uid } from "../utils/id.ts";

import { ref } from "vue";
export const backupWarning = ref("");
const prefix = "woo_backup_pending_";
interface BackupDB extends DBSchema {
  snapshots: { key: string; value: Backup };
}
let connection: Promise<IDBPDatabase<BackupDB>> | undefined;
function openStore() {
  return (connection ??= openDB<BackupDB>("woo_backups", 1, {
    upgrade(db) {
      db.createObjectStore("snapshots", { keyPath: "id" });
    },
    blocking(_current, _next, event) {
      (event.target as IDBDatabase).close();
      connection = undefined;
    },
    terminated() {
      connection = undefined;
    },
  }).catch((error) => {
    connection = undefined;
    throw error;
  }));
}
async function persist(entry: Backup) {
  const db = await openStore();
  const tx = db.transaction("snapshots", "readwrite");
  const store = tx.store;
  // Deduplication and retention must observe one transaction, even across tabs.
  async function save() {
    if ((await store.getKey(entry.id)) !== undefined) return;
    if (entry.kind === "manual") {
      await store.add(entry);
      return;
    }
    const group = (await store.getAll()).filter(
      (row) => row.kind === entry.kind,
    );
    if (group.some((row) => row.raw === entry.raw)) return;
    const limit = entry.kind === "daily" ? 7 : 5;
    const expired = [entry, ...group]
      .sort((a, b) => b.time - a.time)
      .slice(limit);
    await Promise.all([
      store.add(entry),
      ...expired.map((row) => store.delete(row.id)),
    ]);
  }
  await Promise.all([tx.done, save()]);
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
  const rows = (await (await openStore()).getAll("snapshots")).sort(
    (a, b) => b.time - a.time,
  );
  backupWarning.value = "";
  return rows;
}
export async function forgetBackup(id: string) {
  await (await openStore()).delete("snapshots", id);
}
