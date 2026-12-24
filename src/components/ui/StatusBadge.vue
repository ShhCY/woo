<script setup lang="ts">
import { STATUS } from "../../app/config.ts";
defineProps<{ code: string | number; label?: string }>();
</script>
<template>
  <span class="status" :class="STATUS[code].className">{{
    label || STATUS[code].name
  }}</span>
</template>
