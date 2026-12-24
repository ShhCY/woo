<script setup lang="ts">
import { PanelLeft } from "@lucide/vue";
import IconButton from "../components/ui/IconButton.vue";
import { useShell } from "../shell";
import { useLayout } from "../breakpoints";
import { nextTick } from "vue";
const { inside } = defineProps<{ inside?: boolean }>();
const { desktop } = useLayout(),
  shell = useShell();
async function toggle() {
  if (desktop.value) shell.collapsed = inside;
  else if (inside) shell.close();
  else return shell.expand();
  await nextTick();
  document
    .querySelector<HTMLElement>(inside ? "#mobileMenuBtn" : ".fold")
    ?.focus();
}
</script>
<template>
  <IconButton
    :id="inside ? undefined : 'mobileMenuBtn'"
    :class="inside ? 'fold' : 'mobile-menu-btn'"
    aria-controls="sidebar"
    :aria-expanded="desktop ? !shell.collapsed : shell.open"
    :label="inside ? '收起导航' : desktop ? '展开导航' : '打开侧边导航栏'"
    @click="toggle"
    ><PanelLeft :size="19"
  /></IconButton>
</template>
