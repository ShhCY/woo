<script setup lang="ts">
import { getCategoryPath } from "../app/core/query.ts";
import { popup } from "../app/components/menu.ts";
const { categories, empty } = defineProps<{
  categories: Category[];
  empty?: string;
}>();
const model = defineModel<string>({ required: true });
function choose(event: MouseEvent) {
  popup(event.currentTarget, [], (v) => (model.value = v), {
    categories,
    empty,
    selected: model.value,
  });
}
</script>
<template>
  <button
    type="button"
    class="form-control scope-picker"
    aria-haspopup="dialog"
    :data-overflow="getCategoryPath(model) || empty || '请选择分类'"
    @click="choose"
  >
    {{ getCategoryPath(model) || empty || "请选择分类" }}
  </button>
</template>
