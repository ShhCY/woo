<script setup>
import { Plus, Ellipsis } from "lucide-vue-next";
import { computed, ref, watch } from "vue";
import { state } from "../../js/state.js";
import { db } from "../../js/core/database.js";
import { getSystem } from "../../js/core/query.js";
import { STATUS } from "../../js/config.js";
import { statusChoices } from "../../js/components/statusPicker.js";
import { openItemModal } from "../../js/forms/itemForm.js";
import { openCategoryManager } from "../../js/forms/categoryForm.js";
import { deleteSystem, openSystemModal } from "../../js/forms/systemForm.js";
import { queueViewSave } from "../../js/router.js";
import PageHeader from "./PageHeader.vue";
import Stats from "./Stats.vue";
import SortButton from "./SortButton.vue";
import Inventory from "./Inventory.vue";
import Categories from "./Categories.vue";
import Tag from "./Tag.vue";
const system = getSystem(state.systemId);
const sheet = ref(null),
  filters = ref(null),
  showTree = ref(false);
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
function selectStat(code) {
  reset(true);
  if (STATUS[code]) state.statuses = [code];
}
function add() {
  openItemModal(system.id, state.categoryId);
}
function showFilters(event) {
  const dialog = filters.value;
  dialog.showModal();
  const bounds = event.currentTarget.getBoundingClientRect();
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
function manage() {
  sheet.value.close();
  openCategoryManager(system.id);
}
</script>
<template>
  <template v-if="system">
    <PageHeader :title="system.name">
      <details class="system-actions-menu">
        <summary class="icon-btn" aria-label="系统设置" title="系统设置">
          <Ellipsis :size="20" />
        </summary>
        <div class="system-actions-popover">
          <button class="system-menu-action" @click="manage">管理分类</button>
          <button
            class="system-menu-action"
            id="editCurrentSystemBtn"
            @click="openSystemModal(system.id)"
          >
            编辑系统
          </button>
          <button
            class="system-menu-action danger"
            id="deleteCurrentSystemBtn"
            @click="deleteSystem(system.id)"
          >
            删除系统
          </button>
        </div>
      </details>
      <button
        class="btn primary"
        id="addItemBtn"
        @click="add"
        title="新增物品"
        aria-label="新增物品"
      >
        <Plus :size="20" />
      </button>
    </PageHeader>
    <Stats :system-id="system.id" @choose="selectStat" />
    <div class="workspace">
      <aside id="treeDock">
        <Categories v-if="!showTree" @manage="manage" />
      </aside>
      <dialog
        id="categorySheet"
        ref="sheet"
        @click.self="sheet.close()"
        @close="showTree = false"
      >
        <button class="btn" id="closeTree" @click="sheet.close()">关闭</button
        ><Categories v-if="showTree" @manage="manage" @close="sheet.close()" />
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
                      $event.target.checked = true;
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
