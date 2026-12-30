<script setup lang="ts">
import InventoryToolbar from "./InventoryToolbar.vue";

import Empty from "../components/ui/Empty.vue";

import Sheet from "../components/ui/Sheet.vue";

import CreateButton from "./CreateButton.vue";
import { useSwipe } from "@vueuse/core";
import MoreMenu from "./MoreMenu.vue";
import { computed, ref, watch } from "vue";

import { state } from "../app/state.ts";

import { getSystem } from "../app/core/query.ts";
import { STATUS } from "../app/config.ts";

import { openItemModal } from "../app/forms/itemForm.ts";
import { openCategoryManager } from "../app/forms/categoryForm.ts";
import { deleteSystem, openSystemModal } from "../app/forms/systemForm.ts";
import { queueViewSave } from "../app/router.ts";
import PageHeader from "./PageHeader.vue";
import Stats from "./Stats.vue";

import Inventory from "./Inventory.vue";
import Categories from "./Categories.vue";
import { db } from "../app/core/database";
import { itemCount, uncategorizedCount } from "../app/services/statistics";
const hasCategories = computed(() =>
  db.categories.some((c) => c.systemId === state.systemId),
);
watch(
  () => [
    state.categoryScope,
    hasCategories.value,
    uncategorizedCount(state.systemId),
    itemCount(state.systemId),
  ],
  () => {
    const n = uncategorizedCount(state.systemId);
    if (!hasCategories.value || !n || n === itemCount(state.systemId))
      state.categoryScope = "all";
  },
  { immediate: true },
);
const system = computed(() => getSystem(state.systemId));
const sheet = ref<HTMLElement>(),
  showTree = ref(false);
useSwipe(sheet, {
  threshold: 60,
  onSwipeEnd(_, direction) {
    if (direction === "down" && sheet.value?.parentElement?.scrollTop === 0)
      showTree.value = false;
  },
});
watch(
  () => [
    state.keyword,
    state.statuses,
    state.tagIds,
    state.tagMatch,
    state.categoryId,
    state.categoryScope,
    state.excludeStatus,
    state.excludeTags,
  ],
  () => {
    state.selection = null;
    queueViewSave();
  },
  { deep: true },
);
watch(
  () => [state.view, state.expandedCategories, state.categoryTreeMode],
  queueViewSave,
  { deep: true },
);
function reset(all = false) {
  state.statuses = [];
  state.tagIds = [];
  state.tagMatch = "OR";
  state.excludeStatus = false;
  state.excludeTags = false;
  if (all) {
    state.keyword = "";
    state.categoryId = null;
    state.categoryScope = "all";
  }
}
function selectStat(code: string) {
  reset(true);
  if (STATUS[code]) state.statuses = [code];
}
function add() {
  openItemModal(system.value!.id, state.categoryId);
}
function settings(id: string) {
  return [
    { label: "管理分类", run: () => openCategoryManager(id) },
    { label: "编辑系统", run: () => openSystemModal(id) },
    { label: "删除系统", danger: true, run: () => deleteSystem(id) },
  ];
}
</script>
<template>
  <template v-if="system">
    <PageHeader :title="system.name">
      <MoreMenu
        trigger-id="systemSettings"
        label="系统设置"
        :actions="settings(system.id)" />
      <CreateButton id="addItemBtn" label="新增物品" @click="add"
    /></PageHeader>
    <Stats :system-id="system.id" @choose="selectStat" />
    <div class="workspace">
      <aside v-if="hasCategories" id="treeDock" class="tree-dock">
        <Categories v-if="!showTree" />
      </aside>
      <Sheet
        title="分类"
        v-model="showTree"
        id="categorySheet"
        class="category-sheet"
        ><div ref="sheet"><Categories @close="showTree = false" /></div
      ></Sheet>
      <section class="inventory-section">
        <InventoryToolbar
          :has-categories="hasCategories"
          @tree="showTree = true"
          @reset="reset()"
        /><Inventory @add="add" @reset="reset" />
      </section></div
  ></template>
  <Empty v-else>系统不存在或已删除</Empty>
</template>

<style>
.workspace:not(:has(.tree-dock)) {
  display: block;
}
.workspace {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
.tree-dock {
  position: sticky;
  top: 60px;
  max-height: calc(100dvh - 80px);
  overflow: auto;
}
.tree-dock .panel-header,
.category-sheet .panel-header {
  flex-wrap: wrap;
  gap: 8px;
}
.category-sheet {
  border: 0;
  margin: 0;
  padding: 12px;
  width: 280px;
  height: 100dvh;
  max-height: 100dvh;
}
@media (max-width: 1023px) {
  .workspace {
    display: block;
  }
  .tree-dock {
    display: none;
  }
}
@container (max-width:880px) {
  .workspace {
    display: block;
  }
  .tree-dock {
    display: none;
  }
}
@media (max-width: 767px) {
  .category-sheet {
    margin: auto 0 0;
    width: 100%;
    max-width: 100%;
    height: auto;
    max-height: 80dvh;
    border-radius: 14px 14px 0 0;
    padding-bottom: calc(12px + env(safe-area-inset-bottom));
  }
}
.category-sheet .panel-header .actions {
  width: auto;
  flex: none;
}
</style>
