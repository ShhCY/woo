import { SUPABASE_CONFIG_KEY, SUPABASE_SYNC_META_KEY } from "../config.ts";
import { readJSON, writeJSON } from "./storage.ts";

export const targetOf = (c: Config) =>
  JSON.stringify([c.url, c.data_namespace || "default"]);
export function getSupabaseConfig() {
  return readJSON<Config>(SUPABASE_CONFIG_KEY, {});
}
export function saveSupabaseConfig(config: Config) {
  writeJSON(SUPABASE_CONFIG_KEY, config);
}
export function getSupabaseSyncMeta() {
  return readJSON<Meta>(
    SUPABASE_SYNC_META_KEY + targetOf(getSupabaseConfig()),
    {},
  );
}
export function saveSupabaseSyncMeta(meta: Meta) {
  writeJSON(SUPABASE_SYNC_META_KEY + targetOf(getSupabaseConfig()), meta);
}
