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

<style>
.tag {
  display: inline-flex;
  align-items: center;
  border-radius: var(--radius-sm);
  padding: 3px 7px;
  font-size: var(--font-sm);
  margin: 2px 3px 2px 0;
  background: var(--surface-2);
  color: var(--muted);
}
.tag-text {
  max-width: 14em;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.tag-dot {
  border-radius: 50%;
  margin-right: 5px;
  flex: none;
  width: 8px;
  height: 8px;
}
</style>
