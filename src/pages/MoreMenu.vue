<script setup lang="ts">
import {
  DropdownMenuRoot,
  TooltipRoot,
  TooltipTrigger,
  TooltipContent,
  TooltipPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
} from "reka-ui";
import { Ellipsis } from "@lucide/vue";
defineProps<{
  triggerId?: string;
  label: string;
  actions: {
    label: string;
    run: () => unknown;
    disabled?: boolean;
    danger?: boolean;
  }[];
}>();
</script>
<template>
  <DropdownMenuRoot :modal="false"
    ><TooltipRoot :disabled="!triggerId"
      ><TooltipTrigger as-child
        ><DropdownMenuTrigger
          type="button"
          class="icon-btn more-trigger"
          :id="triggerId"
          :aria-label="label"
          ><Ellipsis :size="20" /></DropdownMenuTrigger></TooltipTrigger
      ><TooltipPortal
        ><TooltipContent class="woo-tip" :side-offset="6">{{
          label
        }}</TooltipContent></TooltipPortal
      ></TooltipRoot
    ><DropdownMenuPortal
      ><DropdownMenuContent
        class="woo-more"
        align="end"
        :side-offset="4"
        :collision-padding="8"
        @keydown.esc.stop
      >
        <DropdownMenuItem
          v-for="a in actions"
          :key="a.label"
          :disabled="a.disabled"
          :class="{ danger: a.danger }"
          @select="a.run()"
          >{{ a.label }}</DropdownMenuItem
        >
      </DropdownMenuContent></DropdownMenuPortal
    ></DropdownMenuRoot
  >
</template>
<style>
.more-trigger {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  flex: none;
}
.woo-more {
  background: white;
  z-index: 3500;
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: 12px;
  box-shadow: 0 8px 24px #15273518;
  min-width: 140px;
  max-height: var(--reka-dropdown-menu-content-available-height);
  overflow: auto;
}
.woo-more [role="menuitem"] {
  cursor: pointer;
  padding: 10px 12px;
  border-radius: 8px;
  outline: none;
}
.woo-more [data-highlighted],
.more-trigger:hover {
  background: var(--hover);
}
.woo-more [data-disabled] {
  opacity: 0.45;
  pointer-events: none;
}
.woo-more .danger {
  color: var(--red);
}
@media (pointer: coarse) {
  .more-trigger {
    width: 44px;
    height: 44px;
  }
  .woo-more [role="menuitem"] {
    min-height: 44px;
  }
}
</style>
