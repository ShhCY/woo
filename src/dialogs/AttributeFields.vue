<script setup lang="ts">
const form = defineProps<{
  attributes: Attribute[];
  values: Record<string, Value>;
}>();
</script>
<template>
  <label class="form-group" v-for="a in attributes" :key="a.id"
    >{{ a.name }}{{ a.required ? " *" : "" }}
    <select
      v-if="['SELECT', 'MULTI_SELECT', 'BOOLEAN'].includes(a.dataType)"
      class="form-control attr-input"
      :multiple="a.dataType === 'MULTI_SELECT'"
      :data-attr="a.id"
      v-model="form.values[a.id]"
    >
      <option v-if="a.dataType !== 'MULTI_SELECT'" value="">请选择</option>
      <template v-if="a.dataType === 'BOOLEAN'"
        ><option value="true">是</option>
        <option value="false">否</option></template
      >
      <option v-else v-for="o in a.options" :key="o" :value="o">
        {{ o }}
      </option>
    </select>
    <input
      v-else
      class="form-control attr-input"
      :data-attr="a.id"
      :type="a.dataType.toLowerCase()"
      step="any"
      v-model="form.values[a.id]"
    />
  </label>
</template>
