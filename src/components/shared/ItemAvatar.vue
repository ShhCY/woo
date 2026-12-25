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
