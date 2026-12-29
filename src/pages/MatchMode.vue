<script setup lang="ts">
import { ToggleGroupRoot, ToggleGroupItem } from "reka-ui";
defineProps<{ label: string }>();
const exclude = defineModel<boolean>({ required: true });
</script>
<template>
  <ToggleGroupRoot
    type="single"
    :aria-label="label"
    class="view-toggle mode"
    :model-value="exclude ? 'exclude' : 'include'"
    @update:model-value="
      (v) => {
        if (v) exclude = v === 'exclude';
      }
    "
  >
    <ToggleGroupItem value="include" :class="{ active: !exclude }"
      >包含</ToggleGroupItem
    >
    <ToggleGroupItem value="exclude" :class="{ active: exclude }"
      >排除</ToggleGroupItem
    >
  </ToggleGroupRoot>
</template>
<style scoped>
.mode {
  width: fit-content;
  margin-bottom: 8px;
}
</style>
