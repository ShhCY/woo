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
