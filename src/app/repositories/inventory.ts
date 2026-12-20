import { STORAGE_KEY } from "../config.ts";
import { writeJSON } from "../utils/storage.ts";
export const readRaw = () => localStorage.getItem(STORAGE_KEY);
export const persist = (data: Inventory) => writeJSON(STORAGE_KEY, data);
export const backupDay = () => localStorage.getItem("woo_backup_day");
export const markBackup = (day: string) =>
  localStorage.setItem("woo_backup_day", day);
