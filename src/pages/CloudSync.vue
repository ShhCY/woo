<script setup lang="ts">
import { Button } from "../components/ui/button";

import {
  CollapsibleRoot,
  CollapsibleTrigger,
  CollapsibleContent,
} from "reka-ui";
import { ChevronDown } from "@lucide/vue";

import Input from "../components/ui/Input.vue";
import PageHeader from "./PageHeader.vue";
import { formatDetailDate, now } from "../app/utils/date.ts";
import { difference } from "../app/core/lifecycle.ts";
import { snapshot } from "../app/repositories/backups.ts";
import { showToast, ask } from "../app/components/feedback.ts";

import { db, replaceDB } from "../app/core/database.ts";
import { deepClone } from "../app/core/model.ts";
import { resetNavigation } from "../app/router.ts";
import {
  getSupabaseConfig,
  getSupabaseSyncMeta,
  setupSQL,
  checkUpload,
  fetchSnapshot,
  writeSnapshot,
  inventoryRequest,
  saveSupabaseConfig,
  saveSupabaseSyncMeta,
  targetOf,
} from "../app/services/supabase.ts";

import { ref, computed, reactive } from "vue";
const config = reactive({ ...getSupabaseConfig() });
config.data_namespace ||= "default";
let visibleTarget = targetOf(config);
const configured = ref(!!(config.url && config.key));
const dirty = ref(false),
  busy = ref(false);
const configOpen = ref(!configured.value);
const disabled = computed(() => dirty.value || busy.value || !configured.value);
const status = ref(
  configured.value
    ? "已读取本机配置，可检查云端版本。"
    : "尚未连接 Supabase。请先配置项目 URL 和 Publishable/anon key。",
);
const tone = ref("");
const connected = ref(false);
const direction = ref(getSupabaseSyncMeta().direction);
function setSupabaseStatus(message: string, type = "") {
  status.value = message;
  tone.value = type;
  if (type === "error") configOpen.value = true;
}
function changed() {
  dirty.value = true;
  setSupabaseStatus("请先保存并连接。切换命名空间不会自动替换本机数据。");
}
async function run(task: () => Promise<void>) {
  if (busy.value) return;
  if (
    task !== configureSupabase &&
    visibleTarget !== targetOf(getSupabaseConfig())
  )
    return setSupabaseStatus("其他窗口已切换同步目标，请刷新页面。", "warning");
  busy.value = true;
  try {
    await task();
    direction.value = getSupabaseSyncMeta().direction;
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
      "请填写 Supabase Project URL 和 Publishable/anon key。",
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
      row
        ? "连接成功，云端已有数据。"
        : "连接成功，云端为空。请核对本机数据后上传。",
      "success",
    );
    dirty.value = false;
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
      return setSupabaseStatus(
        "云端尚无东西数据。可以将当前本地数据首次上传。",
        "warning",
      );
    const changed = meta.updatedAt && meta.updatedAt !== remote.updatedAt;
    setSupabaseStatus(
      `云端数据读取成功。\n更新时间：${formatDetailDate(remote.updatedAt)}\n与上次同步相比：${changed ? "云端数据已变化" : meta.updatedAt ? "云端数据未变化" : "尚无同步基线"}`,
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
    setSupabaseStatus("正在下载云端数据…");
    const config = getSupabaseConfig();
    const remote = await readSupabaseSnapshot(config);
    if (!remote.exists) throw new Error("云端没有东西数据，请先上传本地数据。");
    if (
      !(await ask(
        "下载「" +
          (getSupabaseConfig().data_namespace || "default") +
          "」（云端版本 " +
          formatDetailDate(remote.updatedAt) +
          "）将覆盖当前浏览器中的全部东西数据。差异如下：\n" +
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
    replaceDB(deepClone(remote.data), "下载覆盖前");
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

    setSupabaseStatus("云端数据已下载并覆盖本机数据。", "success");
    showToast("云端数据下载成功");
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
    setSupabaseStatus("正在检查云端版本…");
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
          (remote.exists && !meta.updatedAt ? "\n本机尚无同步基线。" : "") +
          (db.items.length === 0 ? "\n本机物品为空。" : "") +
          (remote.exists
            ? "\n云端版本 " + formatDetailDate(remote.updatedAt)
            : ""),
        "上传本机数据",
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
    setSupabaseStatus(
      `本机数据已上传至 Supabase。\n云端更新时间：${formatDetailDate(updatedAt)}`,
      "success",
    );
    showToast("云端数据上传成功");
  } catch (error) {
    setSupabaseStatus(
      "上传失败：" + (error instanceof Error ? error.message : String(error)),
      "error",
    );
  }
}

async function copySQL() {
  try {
    await navigator.clipboard.writeText(setupSQL);
    showToast("SQL 已复制");
  } catch {
    const range = document.createRange();
    range.selectNodeContents(document.getElementById("sqlText")!);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    showToast(
      document.execCommand("copy") ? "SQL 已复制" : "已选中 SQL，请手动复制",
    );
  }
}
</script>
<template>
  <PageHeader title="云端同步" />
  <section class="panel">
    <CollapsibleRoot v-model:open="configOpen">
      <CollapsibleTrigger class="panel-header disclosure">
        <span class="panel-title">Supabase 连接配置</span>
        <span class="muted" id="syncBadge" style="font-size: 12px">{{
          dirty
            ? "待保存"
            : connected
              ? "已连接"
              : configured
                ? "已配置"
                : "未连接"
        }}</span>
        <ChevronDown :size="18" /></CollapsibleTrigger
      ><CollapsibleContent>
        <div class="panel-body">
          <p class="muted" style="margin-top: 0; line-height: 1.7">
            所有设备填写相同的 Project URL 和 Publishable
            Key，使用相同命名空间同步同一份数据。不同命名空间的云端数据互不影响。
          </p>
          <div class="sync-grid">
            <div class="sync-field full">
              <label for="supabaseUrl">Project URL</label
              ><Input
                class="form-control"
                id="supabaseUrl"
                type="url"
                placeholder="https://xxxx.supabase.co"
                v-model="config.url"
                :disabled="busy"
                @input="changed"
              />
            </div>
            <div class="sync-field full">
              <label for="supabaseKey">Publishable key / anon key</label
              ><Input
                class="form-control"
                id="supabaseKey"
                type="password"
                autocomplete="off"
                placeholder="sb_publishable_... 或 anon key"
                v-model="config.key"
                :disabled="busy"
                @input="changed"
              />
            </div>
            <div class="sync-field full">
              <label for="supabaseNamespace"
                >数据命名空间（可选，同一项目内区分多份数据）</label
              ><Input
                class="form-control"
                id="supabaseNamespace"
                maxlength="128"
                placeholder="default"
                v-model="config.data_namespace"
                :disabled="busy"
                @input="changed"
              />
            </div>
          </div>
          <div class="sync-actions" style="margin-top: 12px">
            <Button
              variant="ghost"
              class="btn primary"
              id="saveSupabaseConfigBtn"
              @click="run(configureSupabase)"
              :disabled="busy"
            >
              保存并连接
            </Button>
          </div>
        </div>
      </CollapsibleContent></CollapsibleRoot
    >
    <div class="panel-body">
      <div
        class="sync-status"
        :class="tone"
        role="status"
        id="supabaseSyncStatus"
        style="margin-top: 13px"
      >
        {{ status }}
      </div>
      <div class="sync-actions" style="margin-top: 14px">
        <Button
          variant="ghost"
          class="btn"
          id="checkSupabaseBtn"
          @click="run(checkSupabaseRemote)"
          :disabled="disabled"
        >
          检查云端版本
        </Button>
        <Button
          variant="ghost"
          class="btn"
          id="downloadSupabaseBtn"
          @click="run(downloadSupabaseData)"
          :disabled="disabled"
        >
          下载云端数据
        </Button>
        <Button
          variant="ghost"
          class="btn primary"
          id="uploadSupabaseBtn"
          @click="run(uploadSupabaseData)"
          :disabled="disabled"
        >
          上传本机数据
        </Button>
      </div>
      <p class="sync-note">
        最近同步方向：{{ direction || "暂无记录" }}。同步采用手动上传 /
        下载，并检查上次同步后的云端版本变化。若另一台设备已更新云端数据，会阻止直接覆盖。首次使用建议先导出本地
        JSON 备份。
      </p>
    </div>
  </section>
  <CollapsibleRoot class="panel">
    <CollapsibleTrigger class="panel-header disclosure"
      >首次使用 · 云端建表 SQL<ChevronDown :size="18" /></CollapsibleTrigger
    ><CollapsibleContent>
      <div class="panel-body">
        <Button
          variant="ghost"
          class="btn sync-copy"
          id="copySQL"
          @click="copySQL"
        >
          复制 SQL
        </Button>
        <p class="muted" style="margin-top: 0; line-height: 1.7">
          在 Supabase 控制台打开 SQL Editor，新建查询并执行以下
          SQL（只需执行一次）。之后回到本页填写 URL 和 Key 即可同步。
        </p>
        <pre class="sync-sql" id="sqlText">{{ setupSQL }}</pre>
      </div>
    </CollapsibleContent></CollapsibleRoot
  >
</template>
