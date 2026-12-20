<script setup lang="ts">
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
        <component :is="page" :key="revision" />
      </div>
    </main>
  </div>
</template>
