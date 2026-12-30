<script setup lang="ts">
import { withInventoryWrite } from "../app/core/database.ts";

import { commandKey } from "../composables/useShortcuts";
import { Button } from "../components/ui/button";

import ItemAvatar from "../components/shared/ItemAvatar.vue";

import Frame from "./Frame.vue";
import Tag from "../components/shared/Tag.vue";
import {
  getItemTags,
  getItemAttributes,
  getApplicableAttributes,
  getCategoryPath,
  getSystem,
} from "../app/core/query.ts";
import { formatAttributeValue, isEmptyAttribute } from "../app/utils/format.ts";
import { formatDetailDate } from "../app/utils/date.ts";
import { closeModal } from "../app/components/modal.ts";
import { openItemModal } from "../app/forms/itemForm.ts";
import { archiveDialog } from "../app/forms/recordActions.ts";
import { ask } from "../app/components/feedback.ts";
import { deleteItem } from "../app/services/item.ts";
import { current, reasonName } from "../app/core/lifecycle.ts";
import { STATUS } from "../app/config.ts";

const { item } = defineProps<{ item: Item }>();
const tags = getItemTags(item.id);
const applicable = getApplicableAttributes(item.systemId, item.categoryId);
const attributes = getItemAttributes(item.id)
  .flatMap((a) => {
    const def = applicable.find((x) => x.id === a.attributeId);
    return def && !isEmptyAttribute(a.value)
      ? [{ def, value: formatAttributeValue(def, a.value) }]
      : [];
  })
  .sort((a, b) => a.def.order - b.def.order);
async function remove() {
  if (await ask("删除「" + item.name + "」？可从回收站恢复。", "删除", true)) {
    await withInventoryWrite(() => deleteItem(item.id));
    closeModal();
  }
}
commandKey.on((key) => {
  if (current(item) && (key === "e" || key === "d")) edit(key === "d");
});
function edit(copy = false) {
  closeModal();
  openItemModal(null, null, copy ? null : item.id, copy ? item.id : null);
}
</script>
<template>
  <Frame title="物品详情" wide>
    <div id="itemDetailBody" class="item-detail-body">
      <div class="detail-item-main">
        <div><ItemAvatar :item="item" detail /></div>
        <div class="detail-item-title">
          <h2 class="detail-item-name" id="detailItemName">{{ item.name }}</h2>
          <div class="detail-item-id">物品编号：{{ item.id }}</div>
        </div>
      </div>
      <div class="detail-section">
        <h3 class="detail-section-title">基本信息</h3>
        <div class="detail-info-grid">
          <div
            class="detail-info-item"
            v-for="[label, value] in [
              ['所属系统', getSystem(item.systemId)?.name],
              [
                '所属分类',
                item.categoryId === null
                  ? '未分类'
                  : getCategoryPath(item.categoryId) || '原分类已失效',
              ],
              ['数量', '× ' + item.quantity],
            ]"
            :key="label"
          >
            <div class="detail-info-label">{{ label }}</div>
            <div class="detail-info-value">{{ value }}</div>
          </div>
          <div>
            <div class="detail-info-label">状态</div>
            <span :class="['status', STATUS[item.status].className]">{{
              STATUS[item.status].name
            }}</span>
          </div>
        </div>
      </div>
      <div class="detail-section" v-if="tags.length">
        <h3 class="detail-section-title">标签</h3>
        <div class="detail-tags">
          <Tag v-for="tag in tags" :key="tag.id" :tag="tag" />
        </div>
      </div>
      <div class="detail-section" v-if="attributes.length">
        <h3 class="detail-section-title">属性</h3>
        <div
          class="detail-attribute-row"
          v-for="a in attributes"
          :key="a.def.id"
        >
          <span class="detail-attribute-name">{{ a.def.name }}</span><span
            class="detail-attribute-value"
            >{{ a.value }}</span
          >
        </div>
      </div>
      <section v-if="item.description" class="detail-section">
        <h3 class="detail-section-title">说明</h3>
        <p class="detail-text">
          {{ item.description }}
        </p>
      </section>
      <p v-if="item.archivedAt">
        归档于 {{ formatDetailDate(item.archivedAt) }} ·
        {{ reasonName(item.archiveReason) }}
        {{ item.archiveNote }}
      </p>
      <p v-if="item.deletedAt">删除于 {{ formatDetailDate(item.deletedAt) }}</p>
      <div class="muted">
        创建于 {{ formatDetailDate(item.createdAt) }}<br />更新于
        {{ formatDetailDate(item.updatedAt) }}
      </div>
    </div>
    <template #footer v-if="current(item)"
      ><Button
        variant="danger"
        type="button"
        id="detailDeleteBtn"
        @click="remove"
      >
        删除</Button
      ><Button
        variant="neutral"
        type="button"
        id="detailArchive"
        class="detail-archive"
        @click="
          closeModal();
          archiveDialog([item]);
        "
      >
        归档</Button
      ><Button
        variant="neutral"
        type="button"
        id="detailCopyBtn"
        @click="edit(true)"
      >
        复制</Button
      ><Button
        variant="primary"
        type="button"
        id="detailEditBtn"
        @click="edit()"
      >
        编辑
      </Button></template
    >
  </Frame>
</template>

<style>
.detail-item-main {
  display: flex;
  align-items: flex-start;
  gap: 18px;
  margin-bottom: var(--space-xl);
}
.detail-item-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 68px;
  height: 68px;
  border-radius: var(--radius-md);
  background: var(--surface-2);
  font-size: 30px;
}
.detail-item-title {
  min-width: 0;
  flex: 1;
}
.detail-item-name {
  margin: 0 0 var(--space-xs);
  font-size: 21px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--text);
  overflow-wrap: anywhere;
}
.detail-item-id {
  margin-top: 3px;
  font-size: var(--font-sm);
  color: var(--muted);
}
.detail-section {
  margin-top: var(--space-xl);
}
.detail-section-title {
  margin: 0 0 14px;
  font-size: var(--font-base);
  font-weight: 600;
  color: var(--text);
}
.detail-info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px var(--space-xl);
}
.detail-info-item {
  min-width: 0;
}
.detail-info-label {
  margin-bottom: 6px;
  font-size: var(--font-sm);
  color: var(--muted);
}
.detail-info-value {
  font-size: var(--font-base);
  color: var(--text);
  overflow-wrap: anywhere;
}
.detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}
.detail-attribute-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  padding: 11px 0;
  border-bottom: 1px solid var(--surface-2);
}
.detail-attribute-row:last-child {
  border-bottom: none;
}
.detail-attribute-name {
  flex-shrink: 0;
  font-size: var(--font-md);
  color: var(--muted);
}
.detail-attribute-value {
  font-size: var(--font-md);
  color: var(--text);
  text-align: right;
  overflow-wrap: anywhere;
}
@media (max-width: 600px) {
  .detail-info-grid {
    gap: var(--space-lg);
  }
}
@media (max-width: 1023px) {
  .detail-item-main {
    gap: var(--space-md);
  }
  .detail-item-icon {
    width: 52px;
    height: 52px;
    font-size: 24px;
  }
  .detail-item-name {
    font-size: 18px;
  }
  .detail-info-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
}
.item-detail-body {
  display: grid;
  gap: 24px;
  overflow-wrap: anywhere;
}
.item-detail-body :is(.detail-item-main, .detail-section) {
  margin: 0;
}
.item-detail-body .detail-item-title {
  min-width: 0;
}
.item-detail-body .muted {
  line-height: 1.9;
  font-size: 13px;
}
.detail-archive {
  margin-right: auto;
}
.modal:has(.item-detail-body) .modal-body {
  flex: 1;
  min-height: 0;
}
@media (max-width: 767px) {
  .modal-backdrop:has(.item-detail-body) {
    padding: 0;
  }
  .modal:has(.item-detail-body) {
    height: 100dvh;
    max-height: 100dvh;
    width: 100%;
    border-radius: 0;
    padding-top: env(safe-area-inset-top);
  }
  .modal:has(.item-detail-body) .modal-footer {
    padding: 12px 12px calc(12px + env(safe-area-inset-bottom));
    gap: 6px;
  }
  .modal:has(.item-detail-body) .modal-footer .btn {
    padding: 8px 10px;
    min-height: 44px;
  }
}
.detail-text {
  white-space: pre-wrap;
}
</style>
