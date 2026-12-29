<script setup lang="ts">
import { commandKey } from "../composables/useShortcuts";
import { PanelLeft } from "@lucide/vue";
import IconButton from "../components/ui/IconButton.vue";
import { navigationFocus, useShell } from "../shell";
import { useLayout } from "../breakpoints";
import { nextTick, useTemplateRef } from "vue";
const { inside } = defineProps<{ inside?: boolean }>();
const { desktop } = useLayout(),
  shell = useShell();
const trigger = useTemplateRef<InstanceType<typeof IconButton>>("trigger");
navigationFocus.on((inSidebar) => {
  if (inSidebar === !!inside) trigger.value?.focus();
});
commandKey.on((key) => {
  if (key === "[" && (desktop.value || !inside)) void toggle();
});
async function toggle() {
  if (desktop.value) shell.collapsed = inside;
  else if (inside) shell.close();
  else return shell.expand();
  await nextTick();
  await navigationFocus.trigger(!inside);
}
</script>
<template>
  <IconButton
    ref="trigger"
    shortcut="["
    :id="inside ? undefined : 'mobileMenuBtn'"
    :class="inside ? 'fold' : 'mobile-menu-btn'"
    aria-controls="sidebar"
    :aria-expanded="desktop ? !shell.collapsed : shell.open"
    :label="inside ? '收起导航' : desktop ? '展开导航' : '打开侧边导航栏'"
    @click="toggle"
    ><PanelLeft :size="20"
  /></IconButton>
</template>
