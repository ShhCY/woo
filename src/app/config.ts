export const APP_VERSION = "2.2.1";
export const APP_NAME = "东西";
export const APP_AUTHOR = "ShhCY";
export const DATA_VERSION = 2;
export const STORAGE_KEY = "woo_inventory_storage_v1";

export const STATUS: Record<string, { name: string; className: string }> = {
  0: { name: "使用", className: "status-0" },
  1: { name: "待添置", className: "status-1" },
  2: { name: "待丢弃", className: "status-2" },
  3: { name: "待更换", className: "status-3" },
  4: { name: "闲置", className: "status-4" },
};
export const UI_KEY = "woo_ui_v1";
export const SUPABASE_CONFIG_KEY = "woo_inventory_supabase_config_v1";
export const SUPABASE_SYNC_META_KEY = "woo_inventory_data_meta_v1:";
export const OVERVIEW_LIMIT = 6;
