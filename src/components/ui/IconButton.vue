<script setup lang="ts">
import { Button } from "./button";
import {
  TooltipRoot,
  TooltipContent,
  TooltipTrigger,
  TooltipPortal,
} from "reka-ui";
defineOptions({ inheritAttrs: false });
defineProps<{ label: string }>();
</script>
<template>
  <TooltipRoot
    ><TooltipTrigger as-child
      ><Button
        type="button"
        variant="ghost"
        size="icon"
        class="woo-icon"
        v-bind="$attrs"
        :aria-label="label"
        ><slot /></Button></TooltipTrigger
    ><TooltipPortal
      ><TooltipContent class="woo-tip" :side-offset="6">{{
        label
      }}</TooltipContent></TooltipPortal
    ></TooltipRoot
  >
</template>
