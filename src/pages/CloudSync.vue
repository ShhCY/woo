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
import { useClipboard } from "@vueuse/core";
import { ref } from "vue";
import { useCloudSync } from "../composables/useCloudSync";
import { setupSQL } from "../app/services/supabase.ts";
import { showToast } from "../app/components/feedback.ts";
const {
  config,
  configOpen,
  configured,
  dirty,
  busy,
  status,
  tone,
  connected,
  direction,
  disabled,
  changed,
  run,
  configureSupabase,
  checkSupabaseRemote,
  downloadSupabaseData,
  uploadSupabaseData,
} = useCloudSync();
const sqlText = ref<HTMLElement>();
const { copy, copied } = useClipboard({ legacy: true });
async function copySQL() {
  try {
    await copy(setupSQL);
    if (!copied.value) throw Error();
    showToast("SQL 已复制");
  } catch {
    const range = document.createRange();
    if (!sqlText.value) return;
    range.selectNodeContents(sqlText.value);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    showToast("已选中 SQL，请手动复制");
  }
}
</script>
<template>
  <PageHeader title="云端同步" />
  <section class="panel">
    <CollapsibleRoot v-model:open="configOpen">
      <CollapsibleTrigger class="panel-header disclosure">
        <span class="panel-title">Supabase 连接配置</span>
        <span class="muted text-small" id="syncBadge">{{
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
        <pre class="sync-sql" id="sqlText" ref="sqlText">{{ setupSQL }}</pre>
      </div>
    </CollapsibleContent></CollapsibleRoot
  >
</template>
