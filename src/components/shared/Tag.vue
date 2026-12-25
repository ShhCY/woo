<script setup lang="ts">
defineProps<{ tag: { name: string; color: string } }>();
</script>
<template>
  <span class="tag"
    ><i class="tag-dot" :style="{ backgroundColor: tag.color || '#999' }"></i
    ><span class="tag-text" :data-overflow="tag.name">{{
      tag.name
    }}</span></span
  >
</template>
