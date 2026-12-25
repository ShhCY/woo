<script setup lang="ts">
import { ref } from "vue";
import { useBackDismiss } from "../app/components/overlays";
import IconButton from "../components/ui/IconButton.vue";

import {
  DropdownMenuRoot,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
} from "reka-ui";
import { Ellipsis } from "@lucide/vue";
const open = ref(false);
useBackDismiss(open, () => {
  open.value = false;
});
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
  <DropdownMenuRoot :modal="false" v-model:open="open"
    ><DropdownMenuTrigger as-child
      ><IconButton
        :label="label"
        :hide-tooltip="!triggerId"
        class="more-trigger"
        :id="triggerId"
        ><Ellipsis :size="20" /></IconButton></DropdownMenuTrigger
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
  .woo-more [role="menuitem"] {
    min-height: 44px;
  }
}
</style>
