<script setup lang="ts">
import Checkbox from "../components/ui/Checkbox.vue";

import { Button } from "../components/ui/button";

import Empty from "../components/ui/Empty.vue";

import { computed } from "vue";
import { state } from "../app/state.ts";
import { getFilteredItems } from "../app/services/search.ts";
import { getCategoryPath, getTag } from "../app/core/query.ts";
import { STATUS } from "../app/config.ts";
import { batchActions, openBatch } from "../app/components/batch.ts";
import ItemRow from "./ItemRow.vue";
import RemovableChip from "../components/ui/RemovableChip.vue";
import StatusBadge from "../components/shared/StatusBadge.vue";
import Tag from "../components/shared/Tag.vue";
const emit = defineEmits(["reset", "add"]);
const items = computed(() => getFilteredItems(state.systemId));
const categoryLabel = computed(() =>
  state.categoryScope === "categorized"
    ? "已分类"
    : state.categoryScope === "uncategorized"
      ? "未分类"
      : getCategoryPath(state.categoryId),
);
const filtered = computed(
  () =>
    state.keyword ||
    categoryLabel.value ||
    state.statuses.length ||
    state.tagIds.length,
);
const constrained = computed(
  () => state.tagIds.length || state.statuses.length,
);
const noMatch = computed(() => !!(state.keyword || constrained.value));
function selectAll(checked: boolean | string) {
  state.selection = new Set(
    checked === true ? items.value.map((i) => i.id) : [],
  );
}
</script>
<template>
  <div id="itemListRoot" class="item-list-root">
    <div class="batch-bar" v-if="state.selection">
      <label
        ><Checkbox
          id="pickAll"
          :model-value="
            state.selection.size > 0 && state.selection.size < items.length
              ? 'indeterminate'
              : !!items.length && state.selection.size === items.length
          "
          @update:model-value="selectAll"
        />全选</label
      >
      <span id="pickedCount" class="picked-count" aria-live="polite"
        >已选 {{ state.selection.size }} 项</span
      >
      <Button
        variant="neutral"
        v-for="(label, code) in batchActions"
        :key="code"
        class="small"
        :data-batch="code"
        :disabled="!state.selection.size"
        @click="openBatch"
      >
        <span class="full-label">{{ label }}</span><span class="brief-label">{{
          code === "archive"
            ? "归档"
            : code === "categoryId"
              ? "移动"
              : label.slice(2)
        }}</span>
      </Button>
      <Button
        variant="primary"
        class="small batch-more"
        id="applyBatch"
        aria-haspopup="menu"
        :disabled="!state.selection.size"
        @click="openBatch"
      >
        更多
      </Button>
      <Button
        variant="neutral"
        class="small batch-exit"
        id="exitBatch"
        @click="state.selection = null"
      >
        退出
      </Button>
    </div>
    <div v-else class="inventory-results">
      <span>{{ items.length }} 条物品</span
      ><RemovableChip
        v-if="categoryLabel"
        data-remove-filter="category"
        class="cat-chip"
        :label="categoryLabel"
        @click="
          state.categoryId = null;
          state.categoryScope = 'all';
        "
        ><span class="truncate">{{ categoryLabel }}</span></RemovableChip
      >
      <RemovableChip
        v-for="code in state.statuses"
        :key="code"
        :label="(state.excludeStatus ? '排除：' : '') + STATUS[code].name"
        data-remove-filter="status"
        :data-code="code"
        @click="state.statuses = state.statuses.filter((x) => x !== code)"
        >{{ state.excludeStatus ? "排除：" : "" }}<StatusBadge :code="code"
      /></RemovableChip>
      <RemovableChip
        v-for="id in state.tagIds"
        :key="'tag' + id"
        :label="
          (state.excludeTags ? '排除：' : '') + (getTag(id)?.name || '标签')
        "
        data-remove-filter="tag"
        :data-tag="id"
        @click="state.tagIds = state.tagIds.filter((x) => x !== id)"
        >{{ state.excludeTags ? "排除：" : ""
        }}<Tag v-if="getTag(id)" :tag="getTag(id)!" /></RemovableChip
      ><Button
        variant="neutral"
        v-if="filtered"
        data-remove-filter="all"
        @click="emit('reset', true)"
      >
        清除
      </Button>
    </div>
    <Empty v-if="!items.length">
      {{
        noMatch
          ? "未找到物品"
          : state.categoryId
            ? "此分类暂无物品"
            : "暂无物品"
      }}<Button
        variant="neutral"
        @click="noMatch ? ((state.keyword = ''), emit('reset')) : emit('add')"
      >
        {{ constrained ? "清除筛选" : state.keyword ? "清除搜索" : "新增物品" }}
      </Button>
    </Empty>
    <div v-else-if="state.view === 'card'" class="item-cards">
      <ItemRow v-for="item in items" :item="item" :key="item.id" card />
    </div>
    <div
      v-else
      class="item-table-scroll"
      tabindex="0"
      role="region"
      aria-label="物品列表"
    >
      <table class="item-table">
        <thead>
          <tr>
            <th
              v-for="title in [
                '物品',
                '状态',
                '分类',
                '数量',
                '标签',
                '更新时间',
                '操作',
              ]"
              :key="title"
            >
              {{ title }}
            </th>
          </tr>
        </thead>
        <tbody>
          <ItemRow v-for="item in items" :item="item" :key="item.id" />
        </tbody>
      </table>
    </div>
  </div>
</template>

<style>
.batch-bar label {
  margin-right: auto;
}
.batch-bar input,
[data-pick] {
  accent-color: var(--primary);
  width: 17px;
  height: 17px;
  vertical-align: middle;
  flex: none;
}
.batch-bar button:disabled {
  opacity: 0.5;
  cursor: default;
}
.item-table-scroll:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: -2px;
}
@media (max-width: 480px) {
  .batch-bar {
    gap: 4px;
  }
  .batch-bar label {
    margin-right: 0;
  }
  .batch-bar .picked-count {
    margin-right: auto;
  }
}
@media (max-width: 767px) {
  .item-cards:has([data-pick]) {
    grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
  }
}
.inventory-results [data-remove-filter] {
  background: var(--selected);
  color: var(--primary-text);
}
@media (max-width: 767px) {
  .inventory-results {
    padding-block: 0;
  }
}
.batch-more {
  display: none;
}
.batch-bar {
  background: var(--batch-bg);
  padding: 8px var(--space-lg);
  font-size: var(--font-md);
  display: flex;
  flex-wrap: wrap;
  position: sticky;
  top: var(--bar-height);
  z-index: 10;
}
@media (max-width: 767px) {
  .item-list-root:has(.batch-bar) {
    padding-bottom: 150px;
  }
  [data-batch="add"],
  [data-batch="remove"],
  [data-batch="delete"] {
    display: none;
  }
  .batch-more {
    display: inline-flex;
  }
}
.inventory-section {
  overflow: visible;
  min-width: 0;
}
.inventory-results {
  font-size: var(--font-md);
  color: var(--muted);
  padding: 10px 0;
  border: none;
  flex-wrap: nowrap;
  overflow-x: auto;
  white-space: nowrap;
}
.inventory-results button {
  flex: none;
}
.item-table-scroll {
  overscroll-behavior-x: contain;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow-x: auto;
  max-width: 100%;
}
.cat-chip {
  max-width: 100%;
  overflow-wrap: anywhere;
}
.brief-label {
  display: none;
}
@media (max-width: 767px) {
  .batch-bar {
    position: fixed;
    inset: auto 0 0;
    z-index: 32;
    gap: 6px;
    padding: 10px 8px calc(10px + env(safe-area-inset-bottom));
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .batch-bar .picked-count {
    grid-column: 2/4;
    text-align: center;
  }
  .batch-bar .batch-exit {
    grid-area: 1/4;
  }
  .batch-bar label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
  }
  .batch-bar > button.btn {
    min-height: 44px;
    padding-inline: 4px;
    justify-content: center;
  }
  .full-label {
    display: none;
  }
  .brief-label {
    display: inline;
  }
}
</style>
