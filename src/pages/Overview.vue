<script setup lang="ts">
import { Plus, ChevronRight } from "lucide-vue-next";
import { computed, nextTick } from "vue";
import { state } from "../app/state.ts";
import { db } from "../app/core/database.ts";
import { current } from "../app/core/lifecycle.ts";
import { compareOrder } from "../app/core/model.ts";
import { getSystem, getCategoryPath } from "../app/core/query.ts";
import { STATUS } from "../app/config.ts";
import { navigate, queueViewSave } from "../app/router.ts";
import { itemCount, statusCount } from "../app/services/statistics.ts";
import { matchesItem, sortItems } from "../app/services/search.ts";
import { manageSystems } from "../app/forms/systemManager.ts";
import { archiveDialog } from "../app/forms/recordActions.ts";
import { openItemModal } from "../app/forms/itemForm.ts";
import { openItemDetail } from "../app/components/modal.ts";
import PageHeader from "./PageHeader.vue";
import QuickField from "./QuickField.vue";
import Stats from "./Stats.vue";
import SortButton from "./SortButton.vue";
const search = state.page === "search";
const systems = computed(() => db.systems.slice().sort(compareOrder));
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
function show(code: string) {
  state.overviewList = code;
  queueViewSave();
  nextTick(() => document.querySelector(".main")?.scrollTo(0, 0));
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
            管理系统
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
              <ChevronRight class="overview-arrow" :size="20" /><span
                class="system-card-name"
                >{{ s.name }}</span
              ><span class="system-card-count"
                >{{ itemCount(s.id) }} 件物品</span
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
          <ChevronRight class="overview-arrow" :size="20" /><span
            :class="['pending-label', 'pending-' + code]"
            >{{ STATUS[code].name }}</span
          ><span class="pending-count">{{ statusCount(Number(code)) }}</span>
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
<style>
#woo #overviewBody {
  container-type: inline-size;
}
#woo #overviewBody :is(.system-grid, .detail-grid, .stats) {
  display: grid;
  gap: 20px 16px;
}
#woo #overviewBody .stats .stat-card {
  display: flex;
  flex-direction: column-reverse;
  align-items: flex-start;
  justify-content: center;
  gap: 6px;
  padding: 18px;
  min-height: 108px;
}
#woo #overviewBody .stat-value {
  font-size: 34px;
  line-height: 1.15;
  color: var(--text);
  font-weight: 400;
  margin: 0;
}
#woo #overviewBody .stat-label {
  font-size: 13px;
  margin: 0;
}
#woo #overviewBody .panel-title:not(.result-header *) {
  font-size: 20px;
  font-weight: 500;
}
#woo #overviewBody :is(.systems-section .panel-header, .todo-title) {
  margin: 38px 0 14px;
}
#woo #addSystemBtn {
  font-size: 13px;
  min-height: 34px;
  padding: 6px 16px;
}
#woo #overviewBody :is(.system-grid, .detail-grid) {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
#woo #overviewBody :is(.system-card, .detail-grid .stat-card) {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
  min-height: 90px;
  height: auto;
  padding: 14px 16px;
  gap: 10px;
  text-align: left;
}
#woo #overviewBody .system-card-name {
  font-size: 15px;
  max-width: calc(100% - 22px);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
#woo #overviewBody .system-card-count {
  font-size: 12px;
  margin: 0;
}
.overview-arrow {
  position: absolute;
  right: 10px;
  top: 13px;
  color: #98a2b5;
}
#woo .stat-card .pending-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 14px;
  font-weight: 400;
}
.pending-label::before {
  content: "";
  background: currentColor;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.pending-1 {
  color: #098960;
}
.pending-2 {
  color: #d9434c;
}
.pending-3 {
  color: #098b9b;
}
.pending-count {
  font-size: 25px;
  line-height: 1.1;
  font-weight: 400;
}
@container (max-width:680px) {
  #woo #overviewBody :is(.stats, .system-grid) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  #woo #overviewBody :is(.stats, .system-grid, .detail-grid) {
    gap: 10px;
  }
  #woo #overviewBody :is(.systems-section .panel-header, .todo-title) {
    margin: 24px 0 10px;
  }
  #woo #overviewBody .stats .stat-card {
    min-height: 88px;
    padding: 12px;
  }
  #woo #overviewBody .stat-value {
    font-size: 28px;
  }
  #woo #overviewBody :is(.system-card, .detail-grid .stat-card) {
    min-height: 78px;
    padding: 12px;
  }
  #woo #overviewBody .detail-grid .overview-arrow {
    display: none;
  }
}
@container (max-width:360px) {
  #woo #overviewBody .detail-grid .stat-card {
    padding: 10px 7px;
  }
  .pending-label {
    font-size: 12px;
    gap: 4px;
  }
}
</style>
