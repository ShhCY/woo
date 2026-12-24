<script setup lang="ts">
import {
  TooltipRoot,
  TooltipTrigger,
  TooltipContent,
  TooltipPortal,
} from "reka-ui";
defineProps<{ label: string; disabled?: boolean }>();
</script>
<template>
  <TooltipRoot :disabled="disabled"
    ><TooltipTrigger as-child><slot /></TooltipTrigger
    ><TooltipPortal
      ><TooltipContent class="woo-tip" :side-offset="6">{{
        label
      }}</TooltipContent></TooltipPortal
    ></TooltipRoot
  >
</template>
