<script setup lang="ts">
defineProps<{
  label: string;
  count: number;
  code: string;
  pending?: boolean;
}>();
</script>
<template>
  <button class="stat-card" :data-stat="code">
    <span class="stat-value">{{ count }}</span><span
      class="stat-label"
      :class="pending ? ['pending-label', 'pending-' + code] : []"
      >{{ label }}</span
    >
  </button>
</template>
