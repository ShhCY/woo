<script setup lang="ts">
import { Button } from "../components/ui/button";
import Empty from "../components/ui/Empty.vue";

import InventoryFilters from "./InventoryFilters.vue";
import Sheet from "../components/ui/Sheet.vue";
import {
  ToggleGroupRoot,
  ToggleGroupItem,
  PopoverRoot,
  PopoverContent,
} from "reka-ui";
import { useLayout } from "../breakpoints";
const { mobile } = useLayout();

import Input from "../components/ui/Input.vue";
import CreateButton from "./CreateButton.vue";
import { useSwipe } from "@vueuse/core";
import MoreMenu from "./MoreMenu.vue";
import { computed, ref, watch } from "vue";
import { useBackDismiss } from "../app/components/overlays";
import { state } from "../app/state.ts";

import { getSystem } from "../app/core/query.ts";
import { STATUS } from "../app/config.ts";

import { openItemModal } from "../app/forms/itemForm.ts";
import { openCategoryManager } from "../app/forms/categoryForm.ts";
import { deleteSystem, openSystemModal } from "../app/forms/systemForm.ts";
import { queueViewSave } from "../app/router.ts";
import PageHeader from "./PageHeader.vue";
import Stats from "./Stats.vue";
import SortButton from "./SortButton.vue";
import Inventory from "./Inventory.vue";
import Categories from "./Categories.vue";
const system = computed(() => getSystem(state.systemId));
const sheet = ref<HTMLElement>(),
  filters = ref(false),
  showTree = ref(false),
  triggerButton = ref<InstanceType<typeof Button>>();
const trigger = computed(
  () => triggerButton.value?.$el as HTMLButtonElement | undefined,
);
useBackDismiss(
  () => !mobile.value && filters.value,
  () => {
    filters.value = false;
  },
);
useSwipe(sheet, {
  threshold: 60,
  onSwipeEnd(_, direction) {
    if (direction === "down" && sheet.value?.parentElement?.scrollTop === 0)
      showTree.value = false;
  },
});
const count = computed(() => state.statuses.length + state.tagIds.length);
watch(
  () => [
    state.keyword,
    state.statuses,
    state.tagIds,
    state.tagMatch,
    state.categoryId,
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
  if (all) {
    state.keyword = "";
    state.categoryId = null;
  }
}
function selectStat(code: string) {
  reset(true);
  if (STATUS[code]) state.statuses = [code];
}
function add() {
  openItemModal(system.value!.id, state.categoryId);
}
function outside(e: CustomEvent) {
  if (trigger.value?.contains(e.target as Node)) e.preventDefault();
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
      <aside id="treeDock">
        <Categories v-if="!showTree" />
      </aside>
      <Sheet title="分类" v-model="showTree" id="categorySheet"
        ><div ref="sheet"><Categories @close="showTree = false" /></div
      ></Sheet>
      <section class="inventory-section">
        <div class="inventory-tools">
          <div class="inventory-search">
            <Input
              class="field"
              id="keywordInput"
              placeholder="搜索物品…"
              aria-label="系统内搜索"
              v-model="state.keyword"
            />
            <Button
              variant="ghost"
              class="btn"
              id="openTree"
              @click="showTree = true"
            >
              分类
            </Button>
            <Button
              variant="ghost"
              class="btn"
              id="openFilters"
              aria-haspopup="dialog"
              ref="triggerButton"
              :aria-expanded="filters"
              @click="filters = !filters"
            >
              筛选{{ count ? " (" + count + ")" : "" }}
            </Button>
          </div>
          <div class="inventory-display">
            <SortButton />
            <ToggleGroupRoot
              type="single"
              aria-label="物品视图"
              class="view-toggle"
              :model-value="state.view"
              @update:model-value="
                (v) => {
                  if (v) state.view = String(v);
                }
              "
            >
              <ToggleGroupItem
                :value="mode"
                v-for="(label, mode) in { list: '列表', card: '卡片' }"
                :key="mode"
                :class="{ active: state.view === mode }"
                :data-view="mode"
              >
                {{ label }}
              </ToggleGroupItem></ToggleGroupRoot
            >
          </div>
        </div>
        <Sheet
          v-if="mobile"
          title="筛选"
          id="inventoryFilters"
          v-model="filters"
          ><InventoryFilters @reset="reset()" @close="filters = false"
        /></Sheet>
        <PopoverRoot v-else v-model:open="filters"
          ><PopoverContent
            id="inventoryFilters"
            :reference="trigger"
            align="end"
            :side-offset="6"
            :collision-padding="8"
            aria-labelledby="filterTitle"
            @interact-outside="outside"
            ><InventoryFilters
              @reset="reset()"
              @close="filters = false" /></PopoverContent
        ></PopoverRoot>
        <Inventory @add="add" @reset="reset" />
      </section></div
  ></template>
  <Empty v-else>系统不存在或已删除</Empty>
</template>
