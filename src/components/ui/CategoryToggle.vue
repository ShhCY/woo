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
    <ChevronRight :size="15" />
  </button>
  <span
    v-else
    class="category-tree-toggle"
    aria-hidden="true"
    style="visibility: hidden"
  ></span>
</template>
