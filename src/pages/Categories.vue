<script setup lang="ts">
import { Button } from "../components/ui/button";

import CategoryTree from "../dialogs/CategoryTree.vue";
import { openModal } from "../app/components/modal.ts";
import { db } from "../app/core/database.ts";
import { computed } from "vue";
import { state } from "../app/state.ts";
import { getCategory } from "../app/core/query.ts";
import { categoryCount, itemCount } from "../app/services/statistics.ts";
import { ToggleGroupRoot, ToggleGroupItem } from "reka-ui";
const emit = defineEmits(["close"]);
const visible = computed(() =>
  db.categories.filter((c) => c.systemId === state.systemId),
);
function choose(id: string | null) {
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
      <div class="actions" style="align-items: center">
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
          empty="全部分类"
          @choose="choose($event || null)"
          ><template #count="{ row }"
            ><small>{{ categoryCount(row.id) }}</small></template
          ><template #all-count
            ><small>{{ itemCount(state.systemId) }}</small></template
          ></CategoryTree
        >
        <Button
          variant="ghost"
          v-if="!visible.length"
          class="btn small"
          @click="
            emit('close');
            openModal({
              kind: 'definition',
              type: 'category',
              systemId: state.systemId!,
              id: null,
            });
          "
        >
          新建分类
        </Button>
      </div>
    </div>
  </section>
</template>
