<script setup lang="ts">
import {
  DialogRoot,
  DialogContent,
  DialogPortal,
  DialogOverlay,
  DialogTitle,
  VisuallyHidden,
} from "reka-ui";
defineOptions({ inheritAttrs: false });
defineProps<{ title: string }>();
const open = defineModel<boolean>({ required: true });
</script>
<template>
  <DialogRoot v-model:open="open"
    ><DialogPortal
      ><DialogOverlay class="woo-alert-layer" /><DialogContent
        :aria-describedby="undefined"
        v-bind="$attrs"
        class="woo-sheet"
        @woo-dismiss="open = false"
        @escape-key-down.stop.prevent="open = false"
        ><VisuallyHidden
          ><DialogTitle>{{ title }}</DialogTitle></VisuallyHidden
        ><slot /></DialogContent></DialogPortal
  ></DialogRoot>
</template>
