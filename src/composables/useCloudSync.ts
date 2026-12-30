import { withInventoryWrite, db, replaceDB } from "../app/core/database.ts";
import { formatDetailDate, now } from "../app/utils/date.ts";
import { difference } from "../app/core/lifecycle.ts";
import { snapshot } from "../app/repositories/backups.ts";
import { ask } from "../app/components/feedback.ts";

import { deepClone } from "../app/core/model.ts";
import { resetNavigation } from "../app/router.ts";
import {
  getSupabaseConfig,
  getSupabaseSyncMeta,
  checkUpload,
  fetchSnapshot,
  writeSnapshot,
  inventoryRequest,
  saveSupabaseConfig,
  saveSupabaseSyncMeta,
  targetOf,
} from "../app/services/supabase.ts";

import { ref, computed, reactive } from "vue";

import { useUpdateGuard, protectOperation } from "../app/pwa/guards";
export function useCloudSync() {
  const config = reactive({ ...getSupabaseConfig() });
  config.data_namespace ||= "default";
  let visibleTarget = targetOf(config);
  const configured = ref(!!(config.url && config.key));
  const dirty = ref(false),
    busy = ref(false);
  useUpdateGuard(() => dirty.value, "draft");
  const configOpen = ref(!configured.value);
  const disabled = computed(
    () => dirty.value || busy.value || !configured.value,
  );
  const status = ref(
    configured.value ? "已配置，可检查版本。" : "请先连接 Supabase。",
  );
  const tone = ref("");
  const connected = ref(false);
  const meta = ref(getSupabaseSyncMeta());
  const lastSync = computed(() => {
    const { direction, syncedAt } = meta.value;
    if (!direction) return "暂未同步";
    return syncedAt
      ? "最近同步 " + formatDetailDate(syncedAt) + " · " + direction
      : "最近" + direction;
  });
  function setSupabaseStatus(message: string, type = "") {
    status.value = message;
    tone.value = type;
    if (type === "error") configOpen.value = true;
  }
  function changed() {
    dirty.value = true;
    setSupabaseStatus("请保存并连接。本机库存将保留。");
  }
  async function run(task: () => Promise<void>) {
    if (busy.value) return;
    if (
      task !== configureSupabase &&
      visibleTarget !== targetOf(getSupabaseConfig())
    )
      return setSupabaseStatus(
        "其他窗口已切换同步目标，请刷新页面。",
        "warning",
      );
    busy.value = true;
    try {
      await protectOperation(task);
      meta.value = getSupabaseSyncMeta();
    } finally {
      busy.value = false;
    }
  }
  async function configureSupabase() {
    const url = config.url?.trim() || "";
    const key = config.key?.trim() || "";
    const namespace = (config.data_namespace ?? "").trim() || "default";
    if (!url || !key)
      return setSupabaseStatus(
        "请填写 Project URL 和 Publishable Key。",
        "error",
      );
    let parsed;
    try {
      parsed = new URL(url);
    } catch (_) {
      return setSupabaseStatus("Supabase URL 格式不正确。", "error");
    }
    if (parsed.protocol !== "https:")
      return setSupabaseStatus("Supabase URL 必须使用 HTTPS。", "error");
    try {
      const config = {
        url: url.replace(/\/+$/, ""),
        key,
        data_namespace: namespace,
      };
      setSupabaseStatus("正在验证连接…");
      const row = await inventoryRequest(config);
      saveSupabaseConfig(config);
      visibleTarget = targetOf(config);
      configured.value = true;
      connected.value = true;
      setSupabaseStatus(
        row ? "已连接，云端有数据。" : "云端为空，请核对本机数据后上传。",
        "success",
      );
      dirty.value = false;
      configOpen.value = false;
    } catch (error) {
      setSupabaseStatus(
        "连接失败：" + (error instanceof Error ? error.message : String(error)),
        "error",
      );
    }
  }
  async function readSupabaseSnapshot(config = getSupabaseConfig()) {
    const snapshot = await fetchSnapshot(config);
    connected.value = true;

    return snapshot;
  }
  async function checkSupabaseRemote() {
    try {
      setSupabaseStatus("正在检查云端数据…");
      const remote = await readSupabaseSnapshot();
      const meta = getSupabaseSyncMeta();
      if (!remote.exists)
        return setSupabaseStatus("云端为空，可上传本机数据。", "warning");
      const changed = meta.updatedAt && meta.updatedAt !== remote.updatedAt;
      setSupabaseStatus(
        `更新于 ${formatDetailDate(remote.updatedAt)} · ${changed ? "云端数据已变化" : meta.updatedAt ? "云端数据未变化" : "尚未同步"}`,
        changed ? "warning" : "success",
      );
    } catch (error) {
      setSupabaseStatus(
        "检查失败：" + (error instanceof Error ? error.message : String(error)),
        "error",
      );
    }
  }
  async function downloadSupabaseData() {
    try {
      setSupabaseStatus("正在下载…");
      const config = getSupabaseConfig();
      const remote = await readSupabaseSnapshot(config);
      if (!remote.exists) throw new Error("云端为空，请先上传。");
      if (
        !(await ask(
          "下载「" +
            (getSupabaseConfig().data_namespace || "default") +
            "」（云端版本 " +
            formatDetailDate(remote.updatedAt) +
            "）将覆盖本机库存。\n" +
            difference(db, remote.data) +
            (remote.data.items.length === 0 ? "\n警告：云端物品为空。" : "") +
            "\n确定继续吗？",
          "下载并覆盖",
          true,
        ))
      )
        return setSupabaseStatus("已取消下载。", "warning");
      if (targetOf(config) !== targetOf(getSupabaseConfig()))
        throw Error("同步目标已变化");
      if (
        !remote.data.items.length &&
        db.items.length &&
        !(await ask("云端物品为空，将清空本机物品。", "仍然覆盖", true))
      )
        return setSupabaseStatus("已取消下载。");
      if (targetOf(config) !== targetOf(getSupabaseConfig()))
        throw Error("同步目标已变化");
      const latest = await readSupabaseSnapshot(config);
      if (!latest.exists || latest.updatedAt !== remote.updatedAt)
        throw Error("云端数据已变化，请重新确认");
      if (targetOf(config) !== targetOf(getSupabaseConfig()))
        throw Error("同步目标已变化");
      await withInventoryWrite(() =>
        replaceDB(deepClone(remote.data), "下载覆盖前"),
      );
      try {
        saveSupabaseSyncMeta({
          updatedAt: remote.updatedAt,
          syncedAt: now(),
          direction: "下载",
        });
      } catch {
        resetNavigation();
        return setSupabaseStatus(
          "库存已下载，但同步记录保存失败，请重新检查版本。",
          "warning",
        );
      }
      resetNavigation();

      setSupabaseStatus("下载成功，已替换本机库存。", "success");
    } catch (error) {
      setSupabaseStatus(
        "下载失败：" + (error instanceof Error ? error.message : String(error)),
        "error",
      );
    }
  }
  async function uploadSupabaseData() {
    try {
      const config = getSupabaseConfig();
      setSupabaseStatus("正在检查版本…");
      const remote = await readSupabaseSnapshot(config);
      const meta = checkUpload(config, remote);
      const message = remote.exists
        ? difference(remote.data, db)
        : "首次上传，共 " + db.items.length + " 条物品记录";
      if (
        !(await ask(
          "上传至「" +
            config.data_namespace +
            "」\n" +
            message +
            (remote.exists && !meta.updatedAt ? "\n本机尚未同步。" : "") +
            (db.items.length === 0 ? "\n本机物品为空。" : "") +
            (remote.exists
              ? "\n云端版本 " + formatDetailDate(remote.updatedAt)
              : ""),
          remote.exists ? "上传并覆盖" : "上传",
          remote.exists,
        ))
      )
        return setSupabaseStatus("已取消上传。");
      if (
        remote.exists &&
        remote.data.items.length &&
        !db.items.length &&
        !(await ask("本机物品为空，将清空云端物品。", "仍然覆盖", true))
      )
        return setSupabaseStatus("已取消上传。");
      if (remote.exists)
        snapshot(remote.data, "上传前的云端副本 · " + config.data_namespace);
      const updatedAt = await writeSnapshot(config, remote);
      setSupabaseStatus(`上传成功 · ${formatDetailDate(updatedAt)}`, "success");
    } catch (error) {
      setSupabaseStatus(
        "上传失败：" + (error instanceof Error ? error.message : String(error)),
        "error",
      );
    }
  }

  return {
    config,
    configOpen,
    configured,
    dirty,
    busy,
    status,
    tone,
    connected,
    lastSync,
    disabled,
    changed,
    run,
    configureSupabase,
    checkSupabaseRemote,
    downloadSupabaseData,
    uploadSupabaseData,
  };
}
