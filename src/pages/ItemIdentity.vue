<script setup lang="ts">
import ItemAvatar from "./ItemAvatar.vue";
defineProps<{ item: Item; record?: boolean }>();
</script>
<template>
  <ItemAvatar :item="item" /><template v-if="record"
    ><span :data-overflow="item.name">{{ item.name }}</span> ×
    {{ item.quantity }}</template
  ><button v-else class="recent-main">
    <span class="recent-name" :data-overflow="item.name">{{
      item.name
    }}</span><span class="recent-meta"><slot /></span>
  </button>
</template>
