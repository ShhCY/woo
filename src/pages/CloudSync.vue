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
    showToast("已选中 SQL，请手动复制");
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
        <div class="panel-body" style="padding-bottom: 0">
          <p class="muted" style="margin-top: 0; line-height: 1.7">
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
      >
        {{ status }}
      </div>
      <div class="sync-actions" style="margin-top: 12px">
        <Button
          variant="ghost"
          class="btn"
          id="checkSupabaseBtn"
          @click="run(checkSupabaseRemote)"
          :disabled="disabled"
        >
          检查版本
        </Button>
        <Button
          variant="ghost"
          class="btn"
          id="downloadSupabaseBtn"
          @click="run(downloadSupabaseData)"
          :disabled="disabled"
        >
          下载
        </Button>
        <Button
          variant="ghost"
          class="btn primary"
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
          variant="ghost"
          class="btn sync-copy"
          id="copySQL"
          @click="copySQL"
        >
          复制 SQL
        </Button>
        <p class="muted" style="margin-top: 0; line-height: 1.7">
          在 Supabase SQL Editor 中执行以下 SQL，仅需一次。
        </p>
        <pre class="sync-sql" id="sqlText" ref="sqlText">{{ setupSQL }}</pre>
      </div>
    </CollapsibleContent></CollapsibleRoot
  >
</template>
