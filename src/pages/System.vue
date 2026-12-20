<script setup lang="ts">
import { ToggleGroupRoot, ToggleGroupItem } from "reka-ui";
import TagChoices from "../dialogs/TagChoices.vue";

import Input from "../components/ui/Input.vue";
import CreateButton from "./CreateButton.vue";
import { useSwipe } from "@vueuse/core";
import MoreMenu from "./MoreMenu.vue";
import { computed, ref, watch } from "vue";
import { state } from "../app/state.ts";
import { db } from "../app/core/database.ts";
import { getSystem } from "../app/core/query.ts";
import { STATUS } from "../app/config.ts";
import { statusChoices } from "../app/components/menu.ts";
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
const sheet = ref<HTMLDialogElement>(null!),
  filters = ref<HTMLDialogElement>(null!),
  showTree = ref(false);
useSwipe(sheet, {
  threshold: 60,
  onSwipeEnd(_, direction) {
    if (direction === "down" && sheet.value.scrollTop === 0)
      sheet.value.close();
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
function showFilters(event: MouseEvent) {
  const dialog = filters.value;
  dialog.showModal();
  const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
  if (innerWidth >= 768) {
    dialog.style.left =
      Math.max(8, Math.min(bounds.left, innerWidth - dialog.offsetWidth - 8)) +
      "px";
    dialog.style.top =
      Math.max(
        8,
        Math.min(bounds.bottom + 6, innerHeight - dialog.offsetHeight - 8),
      ) + "px";
  } else {
    dialog.style.left = "";
    dialog.style.top = "";
  }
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
      <dialog
        id="categorySheet"
        aria-label="分类"
        ref="sheet"
        @click.self="sheet.close()"
        @close="showTree = false"
      >
        <Categories v-if="showTree" @close="sheet.close()" />
      </dialog>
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
            <button
              class="btn"
              id="openTree"
              @click="
                showTree = true;
                sheet.showModal();
              "
            >
              分类
            </button>
            <button
              class="btn"
              id="openFilters"
              aria-haspopup="dialog"
              @click="showFilters"
            >
              筛选{{ count ? " (" + count + ")" : "" }}
            </button>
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
        <dialog
          ref="filters"
          id="inventoryFilters"
          aria-labelledby="filterTitle"
          @click.self="filters.close()"
        >
          <form method="dialog">
            <header>
              <strong id="filterTitle">筛选</strong
              ><button class="btn" aria-label="关闭">×</button>
            </header>
            <fieldset>
              <legend>物品状态</legend>
              <div class="filter-options">
                <label class="tag-filter-option"
                  ><input
                    type="checkbox"
                    name="filterStatus"
                    value=""
                    :checked="!state.statuses.length"
                    @change="
                      state.statuses = [];
                      ($event.target as HTMLInputElement).checked = true;
                    "
                  /><span class="status status-0">全部</span></label
                >
                <label
                  class="tag-filter-option"
                  v-for="[id, label] in statusChoices"
                  :key="id"
                  ><input
                    type="checkbox"
                    name="filterStatus"
                    :value="id"
                    v-model="state.statuses"
                  /><span class="status" :class="STATUS[id].className">{{
                    label
                  }}</span></label
                >
              </div>
            </fieldset>
            <fieldset>
              <legend>标签</legend>
              <TagChoices
                :tags="db.tagDefinitions"
                name="filterTag"
                v-model="state.tagIds"
              />
            </fieldset>
            <fieldset>
              <legend>标签匹配</legend>
              <div class="filter-options">
                <label
                  class="tag-filter-option"
                  v-for="(label, mode) in { OR: '包含任一', AND: '同时包含' }"
                  :key="mode"
                  ><input
                    type="radio"
                    name="tagMatch"
                    :value="mode"
                    v-model="state.tagMatch"
                  />{{ label }}</label
                >
              </div>
            </fieldset>
            <footer>
              <button
                type="button"
                class="btn"
                id="resetFilterDraft"
                @click="reset()"
              >
                重置</button
              ><button class="btn primary">关闭</button>
            </footer>
          </form>
        </dialog>
        <Inventory @add="add" @reset="reset" />
      </section></div
  ></template>
  <div v-else class="empty">系统不存在或已删除</div>
</template>
