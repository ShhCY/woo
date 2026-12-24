<script setup lang="ts">
import { Button } from "./button";
import Tooltip from "./Tooltip.vue";
defineOptions({ inheritAttrs: false });
defineProps<{ label: string }>();
</script>
<template>
  <Tooltip :label="label"
    ><Button
      type="button"
      variant="ghost"
      size="icon"
      class="woo-icon"
      v-bind="$attrs"
      :aria-label="label"
      ><slot /></Button
  ></Tooltip>
</template>
