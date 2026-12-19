const marker = "woo_migration_completed";
const keys =
  /^wuji_(inventory_storage_v1$|inventory_supabase_config_v1$|inventory_data_meta_v1:|ui_v1$|backup_day$|backup_pending_)/;
function open(name: string, source: boolean) {
  return new Promise<IDBDatabase | null>((resolve, reject) => {
    const req = indexedDB.open(name);
    req.onupgradeneeded = () => {
      if (source) {
        req.transaction!.abort();
        resolve(null);
      } else req.result.createObjectStore("snapshots", { keyPath: "id" });
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
}
async function copyBackups() {
  const old = await open("wuji_backups", true);
  if (!old) return;
  try {
    const rows = await new Promise<{ id: string }[]>((resolve, reject) => {
      const req = old
        .transaction("snapshots")
        .objectStore("snapshots")
        .getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (!rows.length) return;
    const target = (await open("woo_backups", false))!;
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = target.transaction("snapshots", "readwrite");
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error || Error("备份记录冲突"));
        const store = tx.objectStore("snapshots");
        for (const row of rows) {
          const req = store.get(row.id);
          req.onsuccess = () => {
            if (!req.result) store.add(row);
            else if (JSON.stringify(req.result) !== JSON.stringify(row))
              tx.abort();
          };
        }
      });
    } finally {
      target.close();
    }
  } finally {
    old.close();
  }
}
export async function migrateStorage(storage: Storage) {
  if (storage.getItem(marker)) return;
  const entries = Object.keys(storage)
    .filter((k) => keys.test(k))
    .map((k) => [k, k.replace(/^wuji_/, "woo_"), storage.getItem(k)!] as const);
  await copyBackups();
  if (storage.getItem(marker)) return;
  for (const [source, target, value] of entries) {
    const saved = storage.getItem(target);
    if (
      storage.getItem(source) !== value ||
      (saved !== null && saved !== value)
    )
      throw Error("新旧数据不一致，请核对备份");
  }
  for (const [, target, value] of entries) storage.setItem(target, value);
  storage.setItem(marker, "1");
}
