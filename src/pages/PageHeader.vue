<script setup lang="ts">
import { useShell } from "../shell";
import { useLayout } from "../breakpoints";
const shell = useShell();
const { desktop } = useLayout();
import NavigationButton from "./NavigationButton.vue";
defineProps<{ title: string }>();
</script>
<template>
  <div class="page-header">
    <div class="page-heading">
      <h1 class="page-title">{{ title }}</h1>
      <NavigationButton
        v-if="!desktop || shell.collapsed"
        v-show="desktop || !shell.open"
      />
    </div>
    <div class="actions"><slot /></div>
  </div>
</template>
