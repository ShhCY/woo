<script setup lang="ts">
import { db } from "../app/core/database.ts";
import { compareOrder } from "../app/core/model.ts";
import { getSystem } from "../app/core/query.ts";
import { popup } from "../app/components/menu.ts";
import CategoryField from "./CategoryField.vue";
const { prefix, optional } = defineProps<{
  prefix: string;
  optional?: boolean;
}>();
const system = defineModel<string>("system", { required: true }),
  category = defineModel<string>("category", { required: true });
const placeholder = optional ? "全部系统" : "请选择系统";
function choose(e: MouseEvent) {
  const entries: [string, string][] = db.systems
    .slice()
    .sort(compareOrder)
    .map((s) => [s.id, s.name]);
  entries.unshift(["", placeholder]);
  popup(e.currentTarget, [{ entries, current: system.value }], (v) => {
    if (v !== system.value) {
      system.value = v;
      category.value = "";
    }
  });
}
</script>
<template>
  <label class="form-group"
    >所属系统<button
      type="button"
      class="form-control scope-picker"
      :id="prefix + 'SystemButton'"
      aria-haspopup="menu"
      @click="choose"
    >
      {{ getSystem(system)?.name || placeholder }}
    </button></label
  >
  <label class="form-group"
    >所属分类<CategoryField
      :id="prefix + 'CategoryButton'"
      :categories="db.categories.filter((c) => c.systemId === system)"
      :empty="optional ? '全部分类' : undefined"
      :disabled="!system"
      v-model="category"
  /></label>
</template>
