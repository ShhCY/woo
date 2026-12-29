<script setup lang="ts">
import { X } from "@lucide/vue";
import { Button } from "../ui/button";
defineProps<{ label: string; removalLabel?: string }>();
</script>
<template>
  <Button
    variant="neutral"
    type="button"
    class="filter-chip"
    :aria-label="removalLabel ?? '移除筛选 ' + label"
    ><slot
      ><span class="chip-label">{{ label }}</span></slot
    ><X :size="16" aria-hidden="true"
  /></Button>
</template>
<style scoped>
.filter-chip {
  max-width: 100%;
  gap: 4px;
}
.filter-chip svg {
  flex: none;
}
.filter-chip :deep(.truncate),
.chip-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
