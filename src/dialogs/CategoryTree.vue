<script setup lang="ts">
import { ChevronRight } from "@lucide/vue";

import { computed, ref } from "vue";
import { compareOrder } from "../app/core/model.ts";
import { getCategoryPath } from "../app/core/query.ts";
const { categories, selected, empty } = defineProps<{
  categories: Category[];
  selected: string;
  empty?: string;
}>();
defineEmits<{ choose: [id: string] }>();
const folded = ref(new Set<string>());
const rows = computed(() => {
  const all = categories.slice().sort(compareOrder);
  const result: (Category & { depth: number; branch: boolean })[] = [];
  function visit(parent: string | null, depth: number) {
    for (const c of all.filter((c) => c.parentId === parent)) {
      result.push({
        ...c,
        depth,
        branch: all.some((x) => x.parentId === c.id),
      });
      if (!folded.value.has(c.id)) visit(c.id, depth + 1);
    }
  }
  visit(null, 0);
  return result;
});
</script>
<template>
  <div class="category-tree-list">
    <button
      type="button"
      class="btn small category-tree-filter"
      v-if="empty"
      data-pick-category=""
      :aria-pressed="!selected"
      @click="$emit('choose', '')"
    >
      {{ empty }}
    </button>
    <div
      class="category-tree-row"
      v-for="c in rows"
      :key="c.id"
      :style="{ paddingLeft: Math.min(c.depth * 14, 108) + 'px' }"
    >
      <button
        type="button"
        class="category-tree-toggle"
        :style="{ visibility: c.branch ? 'visible' : 'hidden' }"
        :aria-label="'展开或折叠' + c.name"
        :aria-expanded="!folded.has(c.id)"
        @click="folded.has(c.id) ? folded.delete(c.id) : folded.add(c.id)"
      >
        <ChevronRight :size="15" />
      </button>
      <button
        type="button"
        class="btn small category-tree-filter"
        :data-pick-category="c.id"
        :title="getCategoryPath(c.id)"
        :aria-pressed="selected === c.id"
        @click="$emit('choose', c.id)"
      >
        <span class="category-tree-label">{{ c.name }}</span>
      </button>
    </div>
    <div class="muted" v-if="!empty && !rows.length">请先在系统中创建分类</div>
  </div>
</template>
