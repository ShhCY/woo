<script setup lang="ts">
import { Button } from "./components/ui/button";
import TextTooltip from "./components/ui/TextTooltip.vue";
import { TooltipProvider } from "reka-ui";

import { backupWarning } from "./app/repositories/backups.ts";
import { inventoryStore } from "./app/core/database.ts";
import { state } from "./app/state.ts";
import { navigate } from "./app/router.ts";
import Dialogs from "./dialogs/Dialogs.vue";

import { mainScroll } from "./composables/mainScroll";
import Sidebar from "./pages/Sidebar.vue";
import { useShell } from "./shell";
import { useShortcuts } from "./composables/useShortcuts";
useShortcuts();
const shell = useShell();
function setMain(element: unknown) {
  mainScroll.value = element instanceof HTMLElement ? element : undefined;
}
</script>
<template>
  <TooltipProvider
    :delay-duration="500"
    :skip-delay-duration="0"
    ignore-non-keyboard-focus
  >
    <TextTooltip /><Dialogs />
    <div class="app" :class="{ collapsed: shell.collapsed }">
      <Sidebar />
      <main class="main" :ref="setMain">
        <div class="content" id="appContent">
          <section
            v-if="inventoryStore.warning"
            class="panel panel-body"
            role="alert"
          >
            <h2>库存需要恢复</h2>
            <p>{{ inventoryStore.warning }}</p>
            <Button
              variant="neutral"
              v-if="state.page !== 'settings'"
              @click="navigate('settings')"
            >
              导出原文或恢复备份
            </Button>
          </section>
          <div
            role="alert"
            v-if="backupWarning && state.page !== 'settings'"
            class="sync-note"
          >
            {{ backupWarning }}
            <Button
              variant="neutral"
              class="small"
              @click="navigate('settings')"
            >
              本地数据
            </Button>
          </div>
          <RouterView
            v-if="
              !inventoryStore.warning ||
              ['settings', 'sync'].includes(state.page)
            "
            :key="$route.path"
          />
        </div>
      </main>
    </div>
  </TooltipProvider>
</template>
