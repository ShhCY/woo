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
    <div id="itemDetailBody">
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
