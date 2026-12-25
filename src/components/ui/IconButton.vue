<script setup lang="ts">
import { useTemplateRef } from "vue";
import { unrefElement } from "@vueuse/core";
import { Button } from "./button";
import Tooltip from "./Tooltip.vue";
const button = useTemplateRef<InstanceType<typeof Button>>("button");
defineExpose({
  focus() {
    unrefElement(button)?.focus({ preventScroll: true });
  },
});
defineOptions({ inheritAttrs: false });
defineProps<{ label: string; hideTooltip?: boolean }>();
</script>
<template>
  <Tooltip :label="label" :disabled="hideTooltip"
    ><Button
      ref="button"
      type="button"
      variant="ghost"
      size="icon"
      class="woo-icon"
      v-bind="$attrs"
      :aria-label="label"
      ><slot /></Button
  ></Tooltip>
</template>
