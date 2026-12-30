<script setup lang="ts">
import ItemIdentity from "./ItemIdentity.vue";
defineProps<{ item: Item; record?: boolean }>();
const emit = defineEmits(["inspect"]);
</script>
<template>
  <button
    v-if="record"
    class="record-name"
    :data-inspect="item.id"
    @click="emit('inspect')"
  >
    <ItemIdentity record :item="item" />
  </button>
  <div
    v-else
    class="recent-row"
    :data-open-item="item.id"
    @click="emit('inspect')"
  >
    <ItemIdentity :item="item"><slot name="meta" /></ItemIdentity
    ><span class="recent-end"><slot /></span>
  </div>
</template>

<style>
.recent-row {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: 15px var(--row-inset);
  width: 100%;
  color: inherit;
  text-align: left;
  border: 0;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
}
.recent-row:last-child {
  border-bottom: 0;
}
.recent-row .status {
  font-weight: 400;
}
.recent-main,
.recent-name,
.recent-meta {
  display: block;
  overflow-wrap: anywhere;
}
.recent-end {
  display: grid;
  justify-items: end;
  gap: 0;
  font-size: var(--font-sm);
  flex: none;
}
.recent-main {
  min-width: 0;
  flex: 1;
  text-align: left;
  background: none;
  border: 0;
  color: inherit;
  font: inherit;
  padding: 0;
  cursor: pointer;
}
.recent-meta {
  margin-top: 5px;
}
@media (max-width: 767px) {
  .recent-row {
    gap: var(--space-sm);
  }
}
</style>
