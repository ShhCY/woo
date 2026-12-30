<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { cn } from "./cn";

const props = defineProps<{
  class?: HTMLAttributes["class"];
}>();
</script>

<template>
  <div data-slot="empty" :class="cn(' empty', props.class)">
    <slot />
  </div>
</template>

<style>
.empty {
  text-align: center;
  color: var(--muted);
  padding: 48px 20px;
}
.empty .btn {
  display: block;
  margin: 12px auto 0;
}
</style>
