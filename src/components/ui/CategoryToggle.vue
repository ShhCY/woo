<script setup lang="ts">
import { ChevronRight } from "@lucide/vue";
defineProps<{ branch: boolean; expanded: boolean; name: string }>();
</script>
<template>
  <button
    v-if="branch"
    type="button"
    class="category-tree-toggle"
    :aria-label="'展开或折叠' + name"
    :aria-expanded="expanded"
  >
    <ChevronRight :size="16" />
  </button>
  <span v-else class="category-tree-toggle" aria-hidden="true"></span>
</template>

<style>
.category-tree-toggle svg {
  pointer-events: none;
}
.category-tree-toggle[aria-expanded="true"] svg {
  transform: rotate(90deg);
}
.category-tree-toggle {
  height: 28px;
  flex: none;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  font-size: var(--font-base);
  width: 20px;
  display: grid;
  place-items: center;
  padding: 0;
}
.category-tree-toggle[aria-hidden="true"] {
  visibility: hidden;
}
</style>
