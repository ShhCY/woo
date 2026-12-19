<script setup lang="ts">
defineProps<{ tag: { name: string; color: string } }>();
</script>
<template>
  <span class="tag" :title="tag.name"
    ><i class="tag-dot" :style="{ backgroundColor: tag.color || '#999' }"></i
    ><span class="tag-text">{{ tag.name }}</span></span
  >
</template>
