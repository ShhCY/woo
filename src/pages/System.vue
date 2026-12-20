<script setup lang="ts">
import CreateButton from "./CreateButton.vue";
import { useSwipe } from "@vueuse/core";
import { Ellipsis } from "lucide-vue-next";
import { computed, ref, watch } from "vue";
import { state } from "../app/state.ts";
import { db } from "../app/core/database.ts";
import { getSystem } from "../app/core/query.ts";
import { STATUS } from "../app/config.ts";
import { popup, statusChoices } from "../app/components/menu.ts";
import { openItemModal } from "../app/forms/itemForm.ts";
import { openCategoryManager } from "../app/forms/categoryForm.ts";
import { deleteSystem, openSystemModal } from "../app/forms/systemForm.ts";
import { queueViewSave } from "../app/router.ts";
import PageHeader from "./PageHeader.vue";
import Stats from "./Stats.vue";
import SortButton from "./SortButton.vue";
import Inventory from "./Inventory.vue";
import Categories from "./Categories.vue";
import Tag from "./Tag.vue";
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
function settings(e: MouseEvent) {
  popup(
    e.currentTarget,
    [
      {
        entries: [
          ["category", "管理分类"],
          ["edit", "编辑系统"],
          ["delete", "删除系统"],
        ],
      },
    ],
    (action) => {
      if (action === "category") manage();
      else if (action === "edit") openSystemModal(system.value!.id);
      else if (action === "delete") void deleteSystem(system.value!.id);
    },
  );
}
function manage() {
  sheet.value.close();
  openCategoryManager(system.value!.id);
}
</script>
<template>
  <template v-if="system">
    <PageHeader :title="system.name">
      <button
        type="button"
        id="systemSettings"
        class="icon-btn"
        title="系统设置"
        aria-label="系统设置"
        aria-haspopup="menu"
        @click="settings"
      >
        <Ellipsis :size="20" />
      </button>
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
            <input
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
            <div class="view-toggle">
              <button
                v-for="(label, mode) in { list: '列表', card: '卡片' }"
                :key="mode"
                :class="{ active: state.view === mode }"
                :data-view="mode"
                @click="state.view = mode"
              >
                {{ label }}
              </button>
            </div>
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
              <div class="checkbox-list">
                <label
                  class="checkbox-chip"
                  v-for="tag in db.tagDefinitions"
                  :key="tag.id"
                  ><input
                    type="checkbox"
                    name="filterTag"
                    :value="tag.id"
                    v-model="state.tagIds" /><Tag :tag="tag" /></label
                ><span v-if="!db.tagDefinitions.length" class="muted"
                  >暂无标签</span
                >
              </div>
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
