<script setup lang="ts">
import StatCard from "../components/shared/StatCard.vue";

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
    <StatCard
      :count="count"
      :label="label"
      :code="code"
      v-for="[code, label, count] in cards"
      :key="code"
      :class="{ yellow: code === '4' }"
      :aria-pressed="
        systemId ? state.statuses.includes(code) : state.overviewList === code
      "
      @click="$emit('choose', code)"
    />
  </div>
</template>
