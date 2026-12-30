<script setup lang="ts">
import {
  SelectRoot,
  SelectTrigger,
  SelectContent,
  SelectViewport,
  SelectItem,
  SelectItemText,
  SelectPortal,
  SelectValue,
} from "reka-ui";
import { ChevronDown } from "@lucide/vue";
defineOptions({ inheritAttrs: false });
const model = defineModel<string>();
const props = defineProps<{
  options: [string, string][];
  placeholder?: string;
}>();
</script>
<template>
  <SelectRoot
    :model-value="
      model ? 'v' + model : props.options.some((o) => !o[0]) ? 'v' : undefined
    "
    @update:model-value="model = String($event ?? '').slice(1)"
    ><SelectTrigger v-bind="$attrs" class="woo-field woo-select"
      ><SelectValue :placeholder="props.placeholder || '请选择'" /><ChevronDown
        :size="16" /></SelectTrigger
    ><SelectPortal
      ><SelectContent
        class="woo-more woo-options"
        position="popper"
        :side-offset="4"
        :collision-padding="8"
        ><SelectViewport
          ><SelectItem
            v-for="[id, label] in props.options"
            :key="id"
            :value="'v' + id"
            ><SelectItemText>{{ label }}</SelectItemText></SelectItem
          ></SelectViewport
        ></SelectContent
      ></SelectPortal
    ></SelectRoot
  >
</template>

<style>
.woo-select {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  text-align: left;
}
.woo-select span {
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}
.woo-select svg {
  flex: none;
}
.woo-options {
  width: var(--reka-select-trigger-width);
  max-height: min(340px, var(--reka-select-content-available-height));
  max-width: calc(100vw - 16px);
}
.woo-options [role="option"] {
  cursor: pointer;
  outline: 0;
  border-radius: var(--radius-sm);
  padding: 9px;
  overflow-wrap: anywhere;
}
</style>
