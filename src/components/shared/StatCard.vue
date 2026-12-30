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

<style>
.stat-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
}
.stat-label {
  color: var(--muted);
  font-size: var(--font-md);
}
.stat-value {
  font-size: 24px;
  font-weight: 600;
  margin-top: 10px;
}
button.stat-card {
  text-align: left;
  color: inherit;
  min-width: 0;
  transition:
    border-color 0.15s,
    background 0.15s;
}
.stat-card span {
  display: block;
  overflow-wrap: anywhere;
}
.stat-card[aria-pressed="true"] {
  border-color: var(--primary);
  background: var(--primary-light);
}
@media (max-width: 1023px) {
  .stat-card {
    padding: 14px;
  }
  .stat-value {
    font-size: 23px;
  }
}
.stats {
  gap: 14px;
  margin-bottom: 25px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
@media (max-width: 650px) {
  .stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
:is(.stats, .detail-grid) .stat-card {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  gap: 6px;
  min-height: 96px;
  padding: 16px;
}
.stat-card .stat-value {
  font-size: 24px;
  line-height: 1.2;
  font-weight: 700;
  margin: 0;
}
.stat-card .stat-label {
  font-size: 13px;
  font-weight: 400;
  margin: 0;
}
@media (max-width: 767px), (pointer: coarse) {
  :is(.stats, .detail-grid) .stat-card {
    min-height: 84px;
    padding: 12px;
  }
}
</style>
