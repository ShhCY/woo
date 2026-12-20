<script setup lang="ts">
import { useShell } from "../shell";
const shell = useShell();
import { Button } from "../components/ui/button";
import { PanelLeft } from "lucide-vue-next";
defineProps<{ title: string }>();
</script>
<template>
  <div class="page-header">
    <div class="page-heading">
      <h1 class="page-title">{{ title }}</h1>
      <Button
        variant="ghost"
        size="icon"
        class="mobile-menu-btn"
        id="mobileMenuBtn"
        type="button"
        aria-controls="sidebar"
        :aria-expanded="shell.open"
        @click="shell.expand()"
        aria-label="打开侧边导航栏"
      >
        <PanelLeft :size="19" />
      </Button>
    </div>
    <div class="actions"><slot /></div>
  </div>
</template>
