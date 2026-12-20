<script setup>
import { Plus } from "lucide-vue-next";
import { computed, nextTick } from "vue";
import { state } from "../../js/state.js";
import { db } from "../../js/core/database.js";
import { current } from "../../js/core/lifecycle.js";
import { compareOrder } from "../../js/core/model.js";
import { getSystem, getCategoryPath } from "../../js/core/query.js";
import { STATUS } from "../../js/config.js";
import { navigate, queueViewSave } from "../../js/router.js";
import { itemCount, statusCount } from "../../js/services/statistics.js";
import { matchesItem, sortItems } from "../../js/services/search.js";
import { manageSystems } from "../../js/forms/systemManager.js";
import { archiveDialog } from "../../js/forms/recordActions.js";
import { openItemModal } from "../../js/forms/itemForm.js";
import { openItemDetail } from "../../js/components/itemDetail.js";
import PageHeader from "./PageHeader.vue";
import QuickField from "./QuickField.vue";
import Stats from "./Stats.vue";
import SortButton from "./SortButton.vue";
const search = state.page === "search";
const systems = db.systems.slice().sort(compareOrder);
const key = computed(() => (search ? "search" : state.overviewList));
const title = computed(
  () =>
    ({
      search: "搜索结果",
      all: "全部物品",
      quantity: "物品数量明细",
      pending: "待办事项",
      recent: "最近更新",
    })[key.value] || STATUS[key.value]?.name,
);
const rows = computed(() =>
  sortItems(
    db.items.filter((item) => {
      if (search)
        return (
          (current(item) ||
            (state.searchArchives && item.archivedAt && !item.deletedAt)) &&
          matchesItem(item, state.keyword)
        );
      if (!current(item)) return false;
      if (key.value === "pending") return [1, 2, 3].includes(item.status);
      return !STATUS[key.value] || String(item.status) === key.value;
    }),
  ),
);
function show(code) {
  state.overviewList = code;
  queueViewSave();
  nextTick(() => document.querySelector(".main").scrollTo(0, 0));
}
</script>
<template>
  <PageHeader :title="search ? '搜索' : '总览'"
    ><button
      v-if="!search"
      class="btn primary"
      id="homeAddBtn"
      aria-label="新增物品"
      @click="openItemModal()"
    >
      <Plus :size="20" /></button
  ></PageHeader>
  <div v-if="search" class="global-search">
    <input
      type="search"
      id="globalSearch"
      class="field"
      aria-label="全局搜索"
      placeholder="搜索物品…"
      v-model="state.keyword"
      @input="queueViewSave"
    /><label
      ><input
        type="checkbox"
        id="searchArchives"
        v-model="state.searchArchives"
      />
      包含归档</label
    ><kbd>Ctrl / ⌘ + K</kbd>
  </div>
  <div id="overviewBody">
    <Stats v-if="!search" @choose="show" />
    <template v-if="!key"
      ><section class="systems-section">
        <div class="panel-header">
          <div class="panel-title">系统</div>
          <button class="btn" id="addSystemBtn" @click="manageSystems">
            管理系统 →
          </button>
        </div>
        <div class="panel-body system-grid-wrap">
          <div class="system-grid">
            <button
              class="system-card"
              v-for="s in systems"
              :key="s.id"
              :data-open-system="s.id"
              :title="s.name"
              @click="navigate('system', s.id)"
            >
              <span class="system-card-name">{{ s.name }}</span><span
                class="system-card-count"
                >{{ itemCount(s.id) }} 条物品记录</span
              >
            </button>
            <div v-if="!systems.length" class="empty">
              还没有物品系统<button class="btn" @click="manageSystems">
                新建系统
              </button>
            </div>
          </div>
        </div>
      </section>
      <h2 class="panel-title todo-title">待办</h2>
      <div class="detail-grid">
        <button
          class="stat-card"
          v-for="code in ['1', '2', '3']"
          :key="code"
          :data-stat="code"
          @click="show(code)"
        >
          {{ STATUS[code].name }} · {{ statusCount(Number(code)) }}
        </button>
      </div></template
    >
    <section
      v-else-if="!search || state.keyword.trim()"
      class="panel"
      :data-overview="key"
    >
      <div class="panel-header result-header">
        <div class="panel-title">
          {{ title }} <span class="muted">（{{ rows.length }}）</span>
        </div>
        <SortButton compact /><button
          class="list-link"
          id="backToOverview"
          @click="search ? navigate('home') : show('')"
        >
          返回总览
        </button>
      </div>
      <div class="panel-body recent-list">
        <div
          v-for="item in rows"
          :key="item.id"
          class="recent-row"
          :data-open-item="item.id"
          @click="
            item.archivedAt
              ? archiveDialog([item], true)
              : openItemDetail(item.id)
          "
        >
          <span class="item-avatar emoji-avatar">{{
            item.avatar || "📦"
          }}</span><button class="recent-main">
            <span class="recent-name" :title="item.name">{{
              item.name
            }}</span><span class="recent-meta"
              >{{ getSystem(item.systemId)?.name }} ·
              {{ getCategoryPath(item.categoryId) || "未分类" }}</span
            >
          </button>
          <span class="recent-end"
            ><template v-if="item.archivedAt">已归档</template
            ><template v-else
              ><QuickField :item="item" /><QuickField
                :item="item"
                quantity /></template
          ></span>
        </div>
        <div v-if="!rows.length" class="empty">
          未找到符合条件的物品<button
            class="btn"
            v-if="search"
            @click="
              state.keyword = '';
              queueViewSave();
            "
          >
            清除筛选
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
