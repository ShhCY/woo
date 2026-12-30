<script setup lang="ts">
import FormField from "../components/ui/FormField.vue";

import CreateButton from "../pages/CreateButton.vue";
import { openModal } from "../app/components/modal.ts";

import { db } from "../app/core/database.ts";
import { compareOrder } from "../app/core/model.ts";
import { getSystem } from "../app/core/query.ts";
import { computed } from "vue";
import ChoiceField from "./ChoiceField.vue";
import CategoryField from "./CategoryField.vue";
const { prefix, optional } = defineProps<{
  prefix: string;
  optional?: boolean;
}>();
const system = defineModel<string>("system", { required: true }),
  category = defineModel<string>("category", { required: true });
const placeholder = optional ? "全部系统" : "请选择系统";
const systems = computed(() => {
  const entries: [string, string][] = db.systems
    .slice()
    .sort(compareOrder)
    .map((s) => [s.id, s.name]);
  entries.unshift(["", placeholder]);
  return entries;
});
function choose(v: string) {
  if (v !== system.value) {
    system.value = v;
    category.value = "";
  }
}
function addCategory() {
  if (!system.value) return;
  openModal({
    kind: "definition",
    type: "category",
    systemId: system.value,
    id: null,
    parentId: category.value || undefined,
    afterCreate: (id) => (category.value = id),
  });
}
</script>
<template>
  <FormField
    :target="prefix + 'SystemButton'"
    :label="prefix === 'move' ? '目标系统' : '所属系统'"
    ><ChoiceField
      :id="prefix + 'SystemButton'"
      class="scope-picker"
      :label="prefix === 'move' ? '目标系统' : '所属系统'"
      :entries="systems"
      :model-value="system"
      @choose="choose"
      >{{ getSystem(system)?.name || placeholder }}</ChoiceField
    ></FormField
  ><FormField
    :target="prefix + 'CategoryButton'"
    :label="prefix === 'move' ? '目标分类' : '所属分类'"
    ><template #action
      ><CreateButton
        v-if="!optional"
        :id="prefix + 'AddCategory'"
        :disabled="!system"
        label="新建分类"
        @click="addCategory"
      /> </template
    ><CategoryField
      :id="prefix + 'CategoryButton'"
      :categories="db.categories.filter((c) => c.systemId === system)"
      :empty="optional ? '全部分类' : '未分类'"
      :disabled="!system"
      v-model="category"
    />
  </FormField>
</template>
