<script setup lang="ts">
import { ref } from "vue";
import { useBackDismiss } from "../composables/useBackDismiss";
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
