<script setup lang="ts">
import {
  TooltipRoot,
  TooltipTrigger,
  TooltipContent,
  TooltipPortal,
} from "reka-ui";
import { singleKeys } from "../../composables/shortcutPreference";
import { useTooltipIntent } from "../../composables/useTooltipIntent";
const { active, canOpen } = useTooltipIntent();
const id = Symbol();
function change(open: boolean) {
  if (open && canOpen()) active.value = id;
  else if (active.value === id) active.value = undefined;
}
defineProps<{ label: string; shortcut?: string; disabled?: boolean }>();
</script>
<template>
  <TooltipRoot :open="active === id" @update:open="change" :disabled="disabled"
    ><TooltipTrigger as-child><slot /></TooltipTrigger
    ><TooltipPortal
      ><TooltipContent class="woo-tip" :side-offset="6">{{
        shortcut && singleKeys ? label + "  " + shortcut : label
      }}</TooltipContent></TooltipPortal
    ></TooltipRoot
  >
</template>
