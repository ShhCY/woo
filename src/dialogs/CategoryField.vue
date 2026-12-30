<script setup lang="ts">
import { getCategoryPath } from "../app/core/query.ts";
import {
  PopoverRoot,
  PopoverTrigger,
  PopoverContent,
  PopoverPortal,
} from "reka-ui";
import { ref, computed } from "vue";
import { useBackDismiss } from "../composables/useBackDismiss";
import CategoryTree from "./CategoryTree.vue";
defineOptions({ inheritAttrs: false });
const open = ref(false);
useBackDismiss(open, () => (open.value = false));
const { categories, empty } = defineProps<{
  categories: Category[];
  empty?: string;
}>();
const model = defineModel<string>({ required: true });
const label = computed(
  () => getCategoryPath(model.value) || empty || "请选择分类",
);
function choose(id: string) {
  model.value = id;
  open.value = false;
}
</script>
<template>
  <PopoverRoot v-model:open="open">
    <PopoverTrigger
      v-bind="$attrs"
      type="button"
      class="form-control scope-picker"
      :data-overflow="label"
      >{{ label }}</PopoverTrigger
    >
    <PopoverPortal
      ><PopoverContent
        class="woo-more choice-popup tree-popup"
        :aria-label="label"
        align="start"
        :side-offset="6"
        :collision-padding="8"
        @escape-key-down.stop
      >
        <CategoryTree
          :categories="categories"
          :empty="empty"
          :selected="model"
          @choose="choose"
        /> </PopoverContent
    ></PopoverPortal>
  </PopoverRoot>
</template>
