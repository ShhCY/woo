<script setup lang="ts">
import { computed } from "vue";
import {
  itemCount,
  totalQuantity,
  statusCount,
} from "../app/services/statistics.ts";
import { state } from "../app/state.ts";
const { systemId } = defineProps({ systemId: String });
defineEmits(["choose"]);
const cards = computed<[string, string, number][]>(() => [
  ["all", "物品记录", itemCount(systemId)],
  ["quantity", "物品总量", totalQuantity(systemId)],
  ["0", "使用物品", statusCount(0, systemId)],
  ["4", "闲置物品", statusCount(4, systemId)],
]);
</script>
<template>
  <div class="stats">
    <button
      v-for="[code, label, count] in cards"
      :key="code"
      class="stat-card"
      :class="{ yellow: code === '4' }"
      :data-stat="code"
      :aria-pressed="
        systemId ? state.statuses.includes(code) : state.overviewList === code
      "
      @click="$emit('choose', code)"
    >
      <span class="stat-value">{{ count }}</span><span class="stat-label">{{
        label
      }}</span>
    </button>
  </div>
</template>
