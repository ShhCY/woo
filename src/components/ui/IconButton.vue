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
defineProps<{ label: string; shortcut?: string; hideTooltip?: boolean }>();
</script>
<template>
  <Tooltip :shortcut="shortcut" :label="label" :disabled="hideTooltip"
    ><Button
      ref="button"
      type="button"
      variant="ghost"
      size="icon"
      v-bind="$attrs"
      :aria-label="label"
      ><slot /></Button
  ></Tooltip>
</template>

<style>
button.woo-icon {
  transition-property: color, background-color, box-shadow;
  display: inline-grid;
  place-items: center;
  width: var(--target);
  height: var(--target);
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--icon-color);
  border-radius: var(--radius-md);
  min-height: var(--target);
}
button.woo-icon:hover {
  background: var(--hover);
}
button.woo-icon:not(.field-heading *) svg.lucide {
  width: var(--icon-size);
  height: var(--icon-size);
}
</style>
