import { validateImportedDB } from "../core/validation.ts";
import { now } from "../utils/date.ts";
import { SUPABASE_CONFIG_KEY, SUPABASE_SYNC_META_KEY } from "../config.ts";
import { db, loadWarning, requireLatestLocal } from "../core/database.ts";
import { readJSON, writeJSON } from "../utils/storage.ts";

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

export async function inventoryRequest(
  config: Config,
  method = "GET",
  version: string | null = null,
) {
  const { url, key } = config;
  if (!url || !key) throw new Error("请先保存连接配置。");
  let valid = /^sb_publishable_[A-Za-z0-9_-]+$/.test(key);
  try {
    const parts = key.split(".");
    if (parts.length === 3)
      valid =
        JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")))
          .role === "anon";
  } catch {}
  if (!valid) throw new Error("仅支持 Publishable key 或 anon key。");
  const endpoint = new URL(url);
  if (
    endpoint.protocol !== "https:" ||
    endpoint.username ||
    endpoint.password ||
    endpoint.origin !== url
  )
    throw new Error("请输入完整的 HTTPS 项目根地址。");
  endpoint.pathname = "/rest/v1/woo_inventory_data";
  endpoint.searchParams.set(
    "select",
    method === "GET" ? "data,updated_at" : "updated_at",
  );
  if (method !== "POST")
    endpoint.searchParams.set(
      "data_namespace",
      "eq." + (config.data_namespace || "default"),
    );
  if (method === "PATCH")
    endpoint.searchParams.set("updated_at", "eq." + version);
  const headers: Record<string, string> = { apikey: key };
  if (!key.startsWith("sb_publishable_"))
    headers.Authorization = "Bearer " + key;
  const options: RequestInit = {
    method,
    headers,
    cache: "no-store",
    redirect: "error",
  };
  if (method !== "GET") {
    headers.Prefer = "return=representation";
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(
      method === "POST"
        ? { data_namespace: config.data_namespace || "default", data: db }
        : { data: db },
    );
  }
  const response = await fetch(endpoint, options);
  if (response.status === 404)
    throw new Error(
      "找不到 woo_inventory_data 表，请检查项目地址并运行初始化 SQL。",
    );
  if (response.status === 409) throw new Error("云端已有新数据，请先下载。");
  if (!response.ok)
    throw new Error(
      "请求失败（" + response.status + "），请检查 Key 和表权限。",
    );
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) throw new Error("云端响应格式异常。");
  if (method !== "GET" && !rows.length)
    throw new Error("云端版本已变化或无写入权限，请重新检查。");
  const first: unknown = rows[0];
  if (first === undefined) return null;
  if (
    !first ||
    typeof first !== "object" ||
    !("updated_at" in first) ||
    typeof first.updated_at !== "string"
  )
    throw Error("云端缺少版本时间");
  return {
    updated_at: first.updated_at,
    data: "data" in first ? first.data : null,
  };
}

export const setupSQL = `begin;
create table if not exists public.woo_inventory_data (
  data_namespace text primary key default 'default' check (char_length(data_namespace) between 1 and 128),
  data jsonb not null,
  updated_at timestamptz not null default clock_timestamp()
);
alter table public.woo_inventory_data enable row level security;
revoke all on public.woo_inventory_data from public, anon, authenticated;
grant select, insert (data_namespace, data), update (data) on public.woo_inventory_data to anon;
drop policy if exists woo_read on public.woo_inventory_data;
create policy woo_read on public.woo_inventory_data for select to anon using (true);
drop policy if exists woo_insert on public.woo_inventory_data;
create policy woo_insert on public.woo_inventory_data for insert to anon with check (true);
drop policy if exists woo_update on public.woo_inventory_data;
create policy woo_update on public.woo_inventory_data for update to anon using (true) with check (true);
create or replace function public.woo_inventory_stamp() returns trigger language plpgsql as $$
begin
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end;
$$;
drop trigger if exists woo_stamp on public.woo_inventory_data;
create trigger woo_stamp before update on public.woo_inventory_data
for each row execute function public.woo_inventory_stamp();
commit;`;

export async function fetchSnapshot(config: Config): Promise<Remote> {
  const data = await inventoryRequest(config);
  if (targetOf(config) !== targetOf(getSupabaseConfig()))
    throw new Error("同步目标已变更，请重试。");
  if (!data) return { exists: false, data: null, updatedAt: null };
  if (!validateImportedDB(data.data)) throw Error("无效库存");
  return { exists: true, data: data.data, updatedAt: data.updated_at };
}

// 没有同步基线时由页面请求确认；已有基线且远端变化时阻止上传。
export function checkUpload(
  config: Config,
  remote: Pick<Remote, "exists" | "updatedAt">,
) {
  if (targetOf(config) !== targetOf(getSupabaseConfig()))
    throw new Error("项目已切换，请重试。");
  const meta = getSupabaseSyncMeta();
  if (remote.exists && meta.updatedAt && remote.updatedAt !== meta.updatedAt) {
    throw new Error(
      "检测到云端数据在上次同步后已发生变化。为避免覆盖其他设备的修改，本次上传已阻止。请先下载云端数据或确认如何处理冲突。",
    );
  }
  return meta;
}

export async function writeSnapshot(config: Config, remote: Remote) {
  requireLatestLocal();
  if (loadWarning) throw Error("本机库存尚未通过校验，请先恢复数据");
  if (targetOf(config) !== targetOf(getSupabaseConfig()))
    throw Error("同步目标已变化");
  const saved = await inventoryRequest(
    config,
    remote.exists ? "PATCH" : "POST",
    remote.updatedAt,
  );
  if (targetOf(config) !== targetOf(getSupabaseConfig()))
    throw new Error("已写入原命名空间，请重新检查当前项目。");
  if (!saved) throw Error("未收到云端版本");
  const updatedAt = saved.updated_at;
  saveSupabaseSyncMeta({ updatedAt, syncedAt: now(), direction: "上传" });
  return updatedAt;
}
