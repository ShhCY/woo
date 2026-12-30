<script setup lang="ts">
import { ref } from "vue";
import {
  DropdownMenuRoot,
  DropdownMenuTrigger,
  DropdownMenuPortal,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "reka-ui";
import { useBackDismiss } from "../composables/useBackDismiss";
import StatusBadge from "../components/shared/StatusBadge.vue";
defineOptions({ inheritAttrs: false });
defineProps<{
  label: string;
  entries: [string, string][];
  status?: boolean;
  modelValue: string | number;
}>();
const emit = defineEmits<{ choose: [value: string] }>();
const open = ref(false);
useBackDismiss(open, () => (open.value = false));
</script>
<template>
  <DropdownMenuRoot v-model:open="open" :modal="false">
    <DropdownMenuTrigger v-bind="$attrs" class="form-control" type="button"
      ><slot
    /></DropdownMenuTrigger>
    <DropdownMenuPortal
      ><DropdownMenuContent
        class="woo-more choice-popup"
        align="start"
        :aria-label="label"
        :side-offset="6"
        :collision-padding="8"
        @escape-key-down.stop
      >
        <DropdownMenuRadioGroup
          :model-value="String(modelValue)"
          :aria-label="label"
        >
          <DropdownMenuRadioItem
            v-for="[value, name] in entries"
            :key="value"
            as="button"
            type="button"
            class="system-menu-action"
            :value="value"
            :data-choice="value"
            @select="emit('choose', value)"
          >
            <StatusBadge v-if="status" :code="value" :label="name" /><span
              v-else
              >{{ name }}</span
            >
          </DropdownMenuRadioItem></DropdownMenuRadioGroup
        >
      </DropdownMenuContent></DropdownMenuPortal
    ></DropdownMenuRoot
  >
</template>
