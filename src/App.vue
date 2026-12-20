<script setup lang="ts">
import { loadWarning } from "./app/core/database.ts";
import { state } from "./app/state.ts";
import { navigate } from "./app/router.ts";
import Dialogs from "./dialogs/Dialogs.vue";
import { page, revision } from "./page";
import Sidebar from "./pages/Sidebar.vue";
import { useShell } from "./shell";
const shell = useShell();
</script>
<template>
  <Dialogs />
  <div class="app" :class="{ collapsed: shell.collapsed }">
    <Sidebar />
    <main class="main">
      <div class="content" id="appContent">
        <section v-if="loadWarning" class="panel panel-body" role="alert">
          <h2>库存需要恢复</h2>
          <p>{{ loadWarning }}</p>
          <button
            v-if="state.page !== 'settings'"
            class="btn"
            @click="navigate('settings')"
          >
            导出原文或恢复备份
          </button>
        </section>
        <component
          v-if="!loadWarning || ['settings', 'sync'].includes(state.page)"
          :is="page"
          :key="revision"
        />
      </div>
    </main>
  </div>
</template>
