<script setup lang="ts">
import MultiSelect from "../components/ui/MultiSelect.vue";
import Select from "../components/ui/Select.vue";
import FormField from "../components/ui/FormField.vue";
import { useId } from "vue";
const prefix = useId();
function options(a: Attribute): [string, string][] {
  return [
    ["", "请选择"],
    ...((a.dataType === "BOOLEAN"
      ? [
          ["true", "是"],
          ["false", "否"],
        ]
      : (a.options ?? []).map((x) => [x, x])) as [string, string][]),
  ];
}

const form = defineProps<{
  attributes: Attribute[];
  values: Record<string, Value>;
}>();
</script>
<template>
  <FormField
    v-for="a in attributes"
    :key="a.id"
    :target="prefix + a.id"
    :label="a.name + (a.required ? ' *' : '')"
    ><MultiSelect
      v-if="a.dataType === 'MULTI_SELECT'"
      :id="prefix + a.id"
      :required="a.required"
      :label="a.name"
      :options="a.options ?? []"
      :model-value="
        Array.isArray(form.values[a.id]) ? (form.values[a.id] as string[]) : []
      "
      @update:model-value="form.values[a.id] = $event"
    /><Select
      v-else-if="['SELECT', 'BOOLEAN'].includes(a.dataType)"
      :id="prefix + a.id"
      class="form-control attr-input"
      :data-attr="a.id"
      :options="options(a)"
      :model-value="String(form.values[a.id] ?? '')"
      @update:model-value="form.values[a.id] = $event ?? ''"
    /><input
      :id="prefix + a.id"
      v-else
      class="form-control attr-input"
      :data-attr="a.id"
      :type="a.dataType.toLowerCase()"
      step="any"
      v-model="form.values[a.id]"
    />
  </FormField>
</template>
