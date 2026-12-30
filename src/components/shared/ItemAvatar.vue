<script setup lang="ts">
defineProps<{ item: Item; detail?: boolean }>();
</script>
<template>
  <span
    aria-hidden="true"
    class="emoji-avatar"
    :class="detail ? 'detail-item-icon' : 'item-avatar'"
    >{{ item.avatar || "📦" }}</span
  >
</template>

<style>
.item-avatar {
  width: 38px;
  height: 38px;
  border-radius: var(--radius-md);
  background: var(--surface-2);
  display: grid;
  place-items: center;
  font-size: 18px;
  flex-shrink: 0;
}
</style>
