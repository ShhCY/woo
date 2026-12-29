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
import FilterChip from "../components/shared/FilterChip.vue";
import StatusBadge from "../components/ui/StatusBadge.vue";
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
  <div id="itemListRoot">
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
      <span id="pickedCount" aria-live="polite"
        >已选 {{ state.selection.size }} 项</span
      >
      <Button
        variant="ghost"
        v-for="(label, code) in batchActions"
        :key="code"
        class="btn small"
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
        variant="ghost"
        class="btn small primary"
        id="applyBatch"
        aria-haspopup="menu"
        :disabled="!state.selection.size"
        @click="openBatch"
      >
        更多
      </Button>
      <Button
        variant="ghost"
        class="btn small"
        id="exitBatch"
        @click="state.selection = null"
      >
        退出
      </Button>
    </div>
    <div v-else class="inventory-results">
      <span>{{ items.length }} 条物品</span
      ><FilterChip
        v-if="categoryLabel"
        data-remove-filter="category"
        class="cat-chip"
        :label="categoryLabel"
        @click="
          state.categoryId = null;
          state.categoryScope = 'all';
        "
        ><span class="truncate">{{ categoryLabel }}</span></FilterChip
      >
      <FilterChip
        v-for="code in state.statuses"
        :key="code"
        :label="(state.excludeStatus ? '排除：' : '') + STATUS[code].name"
        data-remove-filter="status"
        :data-code="code"
        @click="state.statuses = state.statuses.filter((x) => x !== code)"
        >{{ state.excludeStatus ? "排除：" : "" }}<StatusBadge :code="code"
      /></FilterChip>
      <FilterChip
        v-for="id in state.tagIds"
        :key="'tag' + id"
        :label="
          (state.excludeTags ? '排除：' : '') + (getTag(id)?.name || '标签')
        "
        data-remove-filter="tag"
        :data-tag="id"
        @click="state.tagIds = state.tagIds.filter((x) => x !== id)"
        >{{ state.excludeTags ? "排除：" : ""
        }}<Tag v-if="getTag(id)" :tag="getTag(id)!" /></FilterChip
      ><Button
        variant="ghost"
        class="btn"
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
        variant="ghost"
        class="btn"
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
