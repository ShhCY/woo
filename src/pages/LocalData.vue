<script setup lang="ts">
import { useUpdateGuard, protectOperation } from "../app/pwa/guards";

import { computed, ref } from "vue";
import { useFileDialog } from "@vueuse/core";
import { Button } from "../components/ui/button";

import { FileDown, FileUp } from "@lucide/vue";
import PageHeader from "./PageHeader.vue";
import BackupList from "./BackupList.vue";
import {
  importJSON,
  exportJSON,
  resetData,
} from "../app/services/localData.ts";
import { db, inventoryStore } from "../app/core/database.ts";
import { DATA_VERSION } from "../app/config.ts";
import { offlineStatus } from "../app/pwa/install.ts";
const input = ref<HTMLInputElement>();
const {
  open: chooseFile,
  onCancel,
  onChange,
  reset,
} = useFileDialog({
  input: computed(() => input.value as HTMLInputElement),
  accept: "application/json,.json",
  multiple: false,
  reset: true,
});
const choosing = ref(false);
useUpdateGuard(() => choosing.value);
onCancel(() => (choosing.value = false));
onChange(async (files) => {
  choosing.value = false;
  const file = files?.[0];
  if (!file) return;
  try {
    await protectOperation(() => importJSON(file));
  } finally {
    reset();
  }
});
</script>
<template>
  <input
    id="importFile"
    type="file"
    accept="application/json,.json"
    hidden
    ref="input"
  />
  <PageHeader title="本地数据"
    ><button
      class="icon-btn more-trigger"
      id="settingsExportBtn"
      title="导出 JSON"
      aria-label="导出 JSON"
      @click="exportJSON"
    >
      <FileDown :size="20" /></button
    ><button
      class="icon-btn more-trigger"
      id="settingsImportBtn"
      aria-label="导入 JSON"
      title="导入 JSON"
      @click="
        choosing = true;
        chooseFile();
      "
    >
      <FileUp :size="20" /></button
  ></PageHeader>
  <section v-if="!inventoryStore.warning" class="panel">
    <div class="panel-header"><div class="panel-title">当前数据概况</div></div>
    <div class="panel-body detail-grid">
      <div>
        <div class="detail-field-label">系统数量</div>
        <div class="detail-field-value">{{ db.systems.length }}</div>
      </div>
      <div>
        <div class="detail-field-label">分类数量</div>
        <div class="detail-field-value">{{ db.categories.length }}</div>
      </div>
      <div>
        <div class="detail-field-label">物品记录</div>
        <div class="detail-field-value">{{ db.items.length }}</div>
      </div>
      <div>
        <div class="detail-field-label">标签数量</div>
        <div class="detail-field-value">{{ db.tagDefinitions.length }}</div>
      </div>
      <div>
        <div class="detail-field-label">属性定义</div>
        <div class="detail-field-value">
          {{ db.attributeDefinitions.length }}
        </div>
      </div>
      <div>
        <div class="detail-field-label">数据版本</div>
        <div class="detail-field-value">V{{ DATA_VERSION }}</div>
      </div>
      <div
        class="sync-note full-width"
        id="storageOffline"
        :hidden="!offlineStatus"
      >
        {{ offlineStatus }}
      </div>
    </div>
  </section>
  <section class="panel">
    <div class="panel-header"><div class="panel-title">备份与恢复</div></div>
    <div class="panel-body"><BackupList /></div>
  </section>
  <section class="panel">
    <div class="panel-header"><div class="panel-title">危险操作</div></div>
    <div class="panel-body">
      <p class="muted">
        清空当前浏览器中的物品管理数据。此操作不可撤销，请先导出备份。
      </p>
      <Button
        variant="ghost"
        class="btn danger"
        id="resetDataBtn"
        @click="protectOperation(resetData)"
      >
        清空并重新初始化
      </Button>
    </div>
  </section>
</template>
