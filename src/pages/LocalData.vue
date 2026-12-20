<script setup lang="ts">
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
function chooseFile() {
  document.getElementById("importFile")?.click();
}
</script>
<template>
  <input
    id="importFile"
    type="file"
    accept="application/json,.json"
    hidden
    @change="importJSON"
  />
  <PageHeader title="本地数据" />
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
        style="grid-column: 1/-1"
        class="sync-note"
        id="storageOffline"
        :hidden="!offlineStatus"
      >
        {{ offlineStatus }}
      </div>
    </div>
  </section>
  <section class="panel">
    <div class="panel-header"><div class="panel-title">本地数据备份</div></div>
    <div class="panel-body">
      <p class="muted">
        本地数据保存在当前浏览器 LocalStorage 中。建议在重要修改前导出 JSON
        备份。
      </p>
      <div class="actions">
        <button class="btn primary" id="settingsExportBtn" @click="exportJSON">
          导出 JSON</button
        ><button class="btn" id="settingsImportBtn" @click="chooseFile">
          导入 JSON
        </button>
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
      <button class="btn danger" id="resetDataBtn" @click="resetData">
        清空并重新初始化
      </button>
    </div>
  </section>
</template>
