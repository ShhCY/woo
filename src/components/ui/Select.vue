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
import { ChevronDown } from "lucide-vue-next";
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
