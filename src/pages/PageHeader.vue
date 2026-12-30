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

<style>
@media (max-width: 1023px) {
  .page-heading .page-title {
    margin: 0;
    overflow-wrap: anywhere;
  }
  .page-header > .actions:empty {
    display: none;
  }
}
.page-header {
  display: flex;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 25;
  background: var(--bg);
  height: var(--bar-height);
  flex-flow: row nowrap;
  gap: 8px;
  align-items: center;
  margin: 0 0 16px;
  padding: 8px 0;
}
.page-heading {
  display: flex;
  flex-direction: row-reverse;
  justify-content: flex-end;
  align-items: center;
  flex: 1;
  min-width: 0;
  width: auto;
  gap: 6px;
}
.page-title {
  position: relative;
  font-weight: 700;
  margin: 0;
  font-size: 20px;
  left: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mobile-menu-btn {
  margin: 0 0 0 -8px;
  flex: none;
}
.page-header > .actions {
  width: auto;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
}
</style>
