<script setup lang="ts">
import { STATUS } from "../../app/config.ts";
defineProps<{ code: string | number; label?: string }>();
</script>
<template>
  <span class="status" :class="STATUS[code].className">{{
    label || STATUS[code].name
  }}</span>
</template>

<style>
.status {
  display: inline-flex;
  align-items: center;
  border-radius: var(--radius-sm);
  padding: var(--space-xs) 7px;
  font-size: var(--font-sm);
  white-space: nowrap;
}
.status-1 {
  color: var(--green);
  background: var(--green-bg);
}
.status-2 {
  color: var(--red);
  background: var(--red-bg);
}
.status-3 {
  color: var(--cyan);
  background: var(--cyan-bg);
}
.status-4 {
  color: var(--yellow);
  background: var(--yellow-bg);
}
.status-0 {
  color: var(--muted);
  background: var(--surface-2);
}
</style>
