<script setup lang="ts">
import Empty from "../components/ui/Empty.vue";

import { computed } from "vue";
import { state } from "../app/state.ts";
import { getFilteredItems } from "../app/services/search.ts";
import { getCategoryPath, getTag } from "../app/core/query.ts";
import { STATUS } from "../app/config.ts";
import { batchActions, openBatch } from "../app/components/batch.ts";
import ItemRow from "./ItemRow.vue";
import Tag from "./Tag.vue";
const emit = defineEmits(["reset", "add"]);
const items = computed(() => getFilteredItems(state.systemId));
const filtered = computed(
  () =>
    state.keyword ||
    state.categoryId ||
    state.statuses.length ||
    state.tagIds.length,
);
function selectAll(event: Event) {
  state.selection = new Set(
    (event.target as HTMLInputElement).checked
      ? items.value.map((i) => i.id)
      : [],
  );
}
</script>
<template>
  <div id="itemListRoot">
    <div class="batch-bar" v-if="state.selection">
      <label
        ><input
          type="checkbox"
          id="pickAll"
          :checked="!!items.length && state.selection.size === items.length"
          :indeterminate="
            state.selection.size > 0 && state.selection.size < items.length
          "
          @change="selectAll"
        />
        全选</label
      >
      <span id="pickedCount" aria-live="polite"
        >已选 {{ state.selection.size }} 项</span
      >
      <button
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
      </button>
      <button
        class="btn small primary"
        id="applyBatch"
        aria-haspopup="menu"
        :disabled="!state.selection.size"
        @click="openBatch"
      >
        更多
      </button>
      <button class="btn small" id="exitBatch" @click="state.selection = null">
        退出
      </button>
    </div>
    <div v-else class="inventory-results">
      <span>{{ items.length }} 条物品</span
      ><button
        type="button"
        v-if="state.categoryId"
        data-remove-filter="category"
        class="btn cat-chip"
        @click="state.categoryId = null"
      >
        {{ getCategoryPath(state.categoryId) }} ×
      </button>
      <button
        class="btn"
        v-for="code in state.statuses"
        :key="code"
        data-remove-filter="status"
        :data-code="code"
        @click="state.statuses = state.statuses.filter((x) => x !== code)"
      >
        {{ STATUS[code].name }} ×
      </button>
      <button
        class="btn"
        v-for="id in state.tagIds"
        :key="'tag' + id"
        data-remove-filter="tag"
        :data-tag="id"
        @click="state.tagIds = state.tagIds.filter((x) => x !== id)"
      >
        <Tag v-if="getTag(id)" :tag="getTag(id)!" /> ×
      </button>
      <button
        class="btn"
        v-if="filtered"
        data-remove-filter="all"
        @click="emit('reset', true)"
      >
        清除
      </button>
    </div>
    <Empty v-if="!items.length">
      {{ filtered ? "未找到符合条件的物品" : "暂无物品"
      }}<button
        class="btn"
        @click="filtered ? emit('reset', true) : emit('add')"
      >
        {{ filtered ? "清除筛选" : "新增物品" }}
      </button>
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
