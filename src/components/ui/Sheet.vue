<script setup lang="ts">
import {
  DialogRoot,
  DialogContent,
  DialogPortal,
  DialogOverlay,
  DialogTitle,
  VisuallyHidden,
} from "reka-ui";
import { ref, watch } from "vue";
import { useBackDismiss } from "../../app/components/overlays";
defineOptions({ inheritAttrs: false });
const props = defineProps<{
  title: string;
  side?: "left" | "right" | "bottom";
}>();
const open = defineModel<boolean>({ required: true });
const trigger = ref<HTMLElement>();
watch(
  open,
  (value) => {
    if (value && document.activeElement instanceof HTMLElement)
      trigger.value = document.activeElement;
  },
  { flush: "sync" },
);
useBackDismiss(open, () => {
  open.value = false;
});
function restoreFocus() {
  if (trigger.value?.isConnected) trigger.value.focus({ preventScroll: true });
}
</script>
<template>
  <DialogRoot v-model:open="open"
    ><DialogPortal :to="props.side === 'left' ? '#woo' : 'body'"
      ><DialogOverlay class="woo-alert-layer" /><DialogContent
        :aria-describedby="undefined"
        v-bind="$attrs"
        class="woo-sheet"
        :data-side="side || 'bottom'"
        @close-auto-focus.prevent="restoreFocus"
        @escape-key-down.stop.prevent="open = false"
        ><VisuallyHidden
          ><DialogTitle>{{ title }}</DialogTitle></VisuallyHidden
        ><slot /></DialogContent></DialogPortal
  ></DialogRoot>
</template>
