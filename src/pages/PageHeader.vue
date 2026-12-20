<script setup lang="ts">
import { useShell } from "../shell";
import { useMediaQuery } from "@vueuse/core";
const shell = useShell();
const desktop = useMediaQuery("(min-width: 1024px)");
import { Button } from "../components/ui/button";
import { PanelLeft } from "lucide-vue-next";
defineProps<{ title: string }>();
</script>
<template>
  <div class="page-header">
    <div class="page-heading">
      <h1 class="page-title">{{ title }}</h1>
      <Button
        v-if="!desktop"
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
        <PanelLeft class="size-icon" :size="19" />
      </Button>
    </div>
    <div class="actions"><slot /></div>
  </div>
</template>
