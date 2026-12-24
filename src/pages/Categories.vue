<script setup lang="ts">
import { openModal } from "../app/components/modal.ts";
import { computed } from "vue";

import { state } from "../app/state.ts";
import { getCategory, getCategoryChildren } from "../app/core/query.ts";
import { categoryCount } from "../app/services/statistics.ts";
import { Switch } from "../components/ui/switch";
const emit = defineEmits(["close"]);
const visible = computed(() => {
  const rows: (Category & {
    depth: number;
    branch: boolean;
    expanded: boolean;
    count: number;
  })[] = [];
  function visit(parent: string | null, depth: number) {
    for (const c of getCategoryChildren(parent)) {
      if (c.systemId !== state.systemId) continue;
      const expanded = state.expandedCategories.has(c.id);
      rows.push({
        ...c,
        depth,
        expanded,
        branch: getCategoryChildren(c.id).length > 0,
        count: categoryCount(c.id),
      });
      if (state.categoryTreeMode && expanded) visit(c.id, depth + 1);
    }
  }
  visit(null, 0);
  return rows;
});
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
        <label class="category-display-switch" title="切换分类展示方式"
          ><span>顶级</span
          ><Switch
            id="categoryTreeModeToggle"
            aria-label="树状显示所有分类"
            :model-value="state.categoryTreeMode"
            @update:model-value="
              state.categoryTreeMode = $event;
              toggleMode();
            "
          /><span>树状</span></label
        >
      </div>
    </div>
    <div class="panel-body">
      <div
        :class="
          state.categoryTreeMode ? 'category-tree-list' : 'category-strip-body'
        "
      >
        <button
          class="btn small category-tree-filter"
          :aria-pressed="!state.categoryId"
          data-category-filter=""
          @click="choose(null)"
        >
          全部分类
        </button>
        <div
          v-for="c in visible"
          :key="c.id"
          class="category-tree-row"
          :style="{ paddingLeft: Math.min(108, c.depth * 18) + 'px' }"
        >
          <button
            v-if="c.branch && state.categoryTreeMode"
            class="category-tree-toggle"
            :data-toggle-category="c.id"
            :aria-expanded="c.expanded"
            :aria-label="'展开或折叠' + c.name"
            @click="
              c.expanded
                ? state.expandedCategories.delete(c.id)
                : state.expandedCategories.add(c.id)
            "
          >
            {{ c.expanded ? "▾" : "▸" }}
          </button>
          <button
            class="btn small category-tree-filter"
            :data-category-filter="c.id"
            :aria-pressed="state.categoryId === c.id"
            @click="choose(c.id)"
          >
            <span class="category-tree-label">{{ c.name }}</span><span
              class="tree-count"
              >{{ c.count }}</span
            >
          </button>
        </div>
        <button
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
        </button>
      </div>
    </div>
  </section>
</template>
