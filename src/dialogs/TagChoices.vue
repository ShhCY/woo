<script setup lang="ts">
import Tag from "../pages/Tag.vue";
const model = defineModel<string[]>({ required: true });
defineProps<{ tags: TagDefinition[]; name: string }>();
</script>
<template>
  <div class="checkbox-list">
    <label class="checkbox-chip" v-for="tag in tags" :key="tag.id"
      ><input
        type="checkbox"
        :name="name"
        :value="tag.id"
        v-model="model" /><Tag :tag="tag" /></label
    ><span v-if="!tags.length" class="muted">暂无标签</span>
  </div>
</template>
