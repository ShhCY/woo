<script setup lang="ts">
import Checkbox from "../components/ui/Checkbox.vue";

import Tag from "../components/shared/Tag.vue";
const model = defineModel<string[]>({ required: true });
defineProps<{ tags: TagDefinition[]; name: string }>();
</script>
<template>
  <div class="checkbox-list">
    <label class="checkbox-chip" v-for="tag in tags" :key="tag.id"
      ><Checkbox
        :name="name"
        :value="tag.id"
        :model-value="model.includes(tag.id)"
        @update:model-value="
          (v) =>
            (model = v ? [...model, tag.id] : model.filter((x) => x !== tag.id))
        " /><Tag :tag="tag" /></label
    ><span v-if="!tags.length" class="muted">暂无标签</span>
  </div>
</template>
