<script setup lang="ts">
import CategoryTree from "../dialogs/CategoryTree.vue";

import { db } from "../app/core/database.ts";
import { computed } from "vue";
import { state } from "../app/state.ts";
import { getCategory } from "../app/core/query.ts";
import {
  categoryCount,
  itemCount,
  uncategorizedCount,
} from "../app/services/statistics.ts";
import { ToggleGroupRoot, ToggleGroupItem } from "reka-ui";
const emit = defineEmits(["close"]);
const visible = computed(() =>
  db.categories.filter((c) => c.systemId === state.systemId),
);
const fixed = computed(() => {
  const n = uncategorizedCount(state.systemId),
    total = itemCount(state.systemId);
  return [
    { scope: "all" as const, label: "全部物品", count: total },
    ...(n && n < total
      ? [
          { scope: "uncategorized" as const, label: "未分类", count: n },
          { scope: "categorized" as const, label: "已分类", count: total - n },
        ]
      : []),
  ];
});
function choose(id: string | null, scope: typeof state.categoryScope = "all") {
  state.categoryScope = scope;
  state.categoryId = id;
  emit("close");
}
function toggleMode() {
  if (!state.categoryTreeMode && getCategory(state.categoryId)?.parentId)
    state.categoryId = null;
}
</script>
<template>
  <section class="panel">
    <div class="panel-header">
      <div class="panel-title">分类</div>
      <div class="actions">
        <ToggleGroupRoot
          class="view-toggle category-mode"
          type="single"
          aria-label="分类显示"
          :model-value="state.categoryTreeMode ? 'tree' : 'top'"
          @update:model-value="
            (v) => {
              if (v) {
                state.categoryTreeMode = v === 'tree';
                toggleMode();
              }
            }
          "
          ><ToggleGroupItem
            value="top"
            :class="{ active: !state.categoryTreeMode }"
            >顶级</ToggleGroupItem
          ><ToggleGroupItem
            value="tree"
            :class="{ active: state.categoryTreeMode }"
            >树状</ToggleGroupItem
          ></ToggleGroupRoot
        >
      </div>
    </div>
    <div class="panel-body">
      <div>
        <CategoryTree
          mode="filter"
          :categories="visible"
          :selected="state.categoryId"
          :top-only="!state.categoryTreeMode"
          :expanded="state.expandedCategories"
          @expand="state.expandedCategories = $event"
          @choose="choose($event || null)"
          ><template #count="{ row }"
            ><small>{{ categoryCount(row.id) }}</small></template
          ><template #filters>
            <button
              v-for="row in fixed"
              :key="row.scope"
              type="button"
              class="tree-all"
              :aria-pressed="
                !state.categoryId && state.categoryScope === row.scope
              "
              :data-category-filter="row.scope === 'all' ? '' : undefined"
              @click="choose(null, row.scope)"
            >
              <span class="tree-all-label">{{ row.label }}</span><small>{{
                row.count
              }}</small>
            </button>
            <hr class="category-divider" /> </template
        ></CategoryTree>
      </div>
    </div>
  </section>
</template>

<style>
.category-divider {
  border: 0;
  width: 100%;
  height: 1px;
  flex: none;
  background: var(--line);
  margin: 3px 0;
}
.view-toggle.category-mode {
  width: auto;
  flex: none;
}
.category-mode button {
  padding-inline: 8px;
  min-width: 0;
}
</style>
