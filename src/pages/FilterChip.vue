<script setup lang="ts">
import { X } from "@lucide/vue";
import { Button } from "../components/ui/button";
defineProps<{ label: string }>();
</script>
<template>
  <Button
    variant="ghost"
    type="button"
    class="btn filter-chip"
    :aria-label="'移除筛选 ' + label"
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
