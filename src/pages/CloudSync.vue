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
  lastSync,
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
    showToast("已复制");
  } catch {
    const range = document.createRange();
    if (!sqlText.value) return;
    range.selectNodeContents(sqlText.value);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    showToast("已选中 SQL，请手动复制", "info");
  }
}
</script>
<template>
  <PageHeader title="云端同步" />
  <section class="panel">
    <CollapsibleRoot v-model:open="configOpen">
      <CollapsibleTrigger class="panel-header disclosure">
        <span class="panel-title">数据同步</span>
        <span class="muted text-small" id="syncBadge">{{
          dirty
            ? "待保存"
            : connected
              ? "已连接"
              : configured
                ? "已配置"
                : "未连接"
        }}</span>
        <ChevronDown :size="16" /></CollapsibleTrigger
      ><CollapsibleContent>
        <div class="panel-body sync-parameters">
          <p class="muted sync-help">
            持有连接配置者可读写所有命名空间，请妥善保管。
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
              <label for="supabaseKey">Publishable Key</label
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
              <label for="supabaseNamespace">数据命名空间</label
              ><Input
                class="form-control"
                id="supabaseNamespace"
                maxlength="128"
                placeholder="default"
                aria-describedby="namespaceHelp"
                v-model="config.data_namespace"
                :disabled="busy"
                @input="changed"
              /><small id="namespaceHelp" class="muted"
                >留空使用 default。不同命名空间分别存储。</small
              >
            </div>
          </div>
          <div class="sync-actions">
            <Button
              variant="primary"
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
      >
        {{ status }}
      </div>
      <div class="sync-actions">
        <Button
          variant="neutral"
          id="checkSupabaseBtn"
          @click="run(checkSupabaseRemote)"
          :disabled="disabled"
        >
          检查版本
        </Button>
        <Button
          variant="neutral"
          id="downloadSupabaseBtn"
          @click="run(downloadSupabaseData)"
          :disabled="disabled"
        >
          下载
        </Button>
        <Button
          variant="primary"
          id="uploadSupabaseBtn"
          @click="run(uploadSupabaseData)"
          :disabled="disabled"
        >
          上传
        </Button>
      </div>
      <p class="sync-note">
        <span v-if="!dirty">{{ lastSync }}<br /></span
        >手动同步。首次使用前建议备份本地数据。
      </p>
    </div>
  </section>
  <CollapsibleRoot class="panel">
    <CollapsibleTrigger class="panel-header disclosure"
      ><span class="panel-title">初始化数据库</span
      ><ChevronDown :size="16" /></CollapsibleTrigger
    ><CollapsibleContent>
      <div class="panel-body">
        <Button
          variant="neutral"
          class="sync-copy"
          id="copySQL"
          @click="copySQL"
        >
          复制 SQL
        </Button>
        <p class="muted sync-help">
          在 Supabase SQL Editor 中执行以下 SQL，仅需一次。
        </p>
        <pre class="sync-sql" id="sqlText" ref="sqlText">{{ setupSQL }}</pre>
      </div>
    </CollapsibleContent></CollapsibleRoot
  >
</template>

<style>
.sync-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 13px;
}
.sync-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.sync-field.full {
  grid-column: 1/-1;
}
.sync-field label {
  color: var(--muted);
  font-size: var(--font-sm);
}
.sync-field input {
  width: 100%;
  height: var(--control-height);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  padding: 0 11px;
  outline: none;
}
.sync-field input:focus {
  border-color: var(--focus-line);
  box-shadow: 0 0 0 3px var(--focus-halo);
}
.sync-status.success {
  color: var(--green);
  background: var(--green-bg);
}
.sync-status.error {
  color: var(--red);
  background: var(--red-bg);
}
.sync-status.warning {
  color: var(--yellow);
  background: var(--yellow-bg);
}
.sync-sql {
  background: var(--code-bg);
  color: var(--hover);
  padding: 14px;
  border-radius: var(--radius-md);
  font: 12px/1.7 monospace;
  overflow: auto;
  max-width: 100%;
  margin: 0;
  user-select: text;
}
.sync-copy {
  font-size: var(--font-sm);
  padding: 6px 10px;
  white-space: nowrap;
}
.sync-status {
  padding: 11px 13px;
  border-radius: var(--radius-md);
  background: var(--surface-2);
  color: var(--muted);
  line-height: 1.6;
  font-size: var(--font-sm);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
@media (max-width: 767px) {
  .sync-grid {
    grid-template-columns: 1fr;
  }
  .sync-field.full {
    grid-column: auto;
  }
}
button.disclosure {
  width: 100%;
  background: transparent;
  border: 0;
  cursor: pointer;
  color: var(--text);
  gap: 10px;
}
.disclosure svg {
  transition: transform 0.16s;
}
.disclosure[data-state="open"] svg {
  transform: rotate(180deg);
}
.disclosure:hover {
  background: var(--hover);
}
.disclosure .text-small {
  margin-left: auto;
}
.sync-parameters.panel-body {
  padding-bottom: 0;
}
.sync-help {
  margin-top: 0;
  line-height: 1.7;
}
.sync-actions {
  display: flex;
  gap: var(--space-sm);
  flex-wrap: wrap;
  margin-top: var(--space-md);
}
</style>
