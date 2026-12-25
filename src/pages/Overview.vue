<script setup lang="ts">
import OverviewResults from "./OverviewResults.vue";
import { Button } from "../components/ui/button";
import Empty from "../components/ui/Empty.vue";

import StatCard from "./StatCard.vue";

import { routes } from "../routes.ts";

import Input from "../components/ui/Input.vue";
import CreateButton from "./CreateButton.vue";
import { Switch } from "../components/ui/switch";
import IconButton from "../components/ui/IconButton.vue";
import { Settings2, ChevronRight } from "@lucide/vue";
import { computed } from "vue";
import { state } from "../app/state.ts";
import { db } from "../app/core/database.ts";

import { compareOrder } from "../app/core/model.ts";

import { STATUS } from "../app/config.ts";
import { navigate, queueViewSave } from "../app/router.ts";
import { itemCount, statusCount } from "../app/services/statistics.ts";

import { manageSystems } from "../app/forms/systemManager.ts";

import { openItemModal } from "../app/forms/itemForm.ts";

import PageHeader from "./PageHeader.vue";

import Stats from "./Stats.vue";

const search = state.page === "search";
const systems = computed(() => db.systems.slice().sort(compareOrder));
const key = computed(() => (search ? "search" : state.overviewList));
function show(code: string) {
  if (!code && history.state?.fromOverview) {
    routes.back();
    return;
  }
  void routes.push({
    name: "home",
    query: code ? { list: code } : {},
    state: { fromOverview: !!code },
  });
}
</script>
<template>
  <PageHeader :title="search ? '搜索' : '总览'"
    ><CreateButton
      v-if="!search"
      id="homeAddBtn"
      label="新增物品"
      @click="openItemModal()"
  /></PageHeader>
  <div v-if="search" class="global-search">
    <Input
      type="search"
      id="globalSearch"
      class="field"
      aria-label="全局搜索"
      placeholder="搜索物品…"
      v-model="state.keyword"
      @input="queueViewSave"
    /><label
      ><Switch
        id="searchArchives"
        aria-label="包含归档"
        v-model="state.searchArchives"
      />包含归档</label
    ><kbd>Ctrl / ⌘ + K</kbd>
  </div>
  <div id="overviewBody">
    <Stats v-if="!search" @choose="show" />
    <template v-if="!key"
      ><section class="systems-section">
        <div class="panel-header">
          <div class="panel-title">系统</div>
          <IconButton
            id="addSystemBtn"
            label="管理系统"
            aria-haspopup="dialog"
            @click="manageSystems"
            ><Settings2 :size="18"
          /></IconButton>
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
                >{{ itemCount(s.id) }} 条记录</span
              >
            </button>
            <Empty v-if="!systems.length">
              暂无系统<Button
                variant="ghost"
                class="btn"
                @click="manageSystems"
              >
                新建系统
              </Button>
            </Empty>
          </div>
        </div>
      </section>
      <h2 class="panel-title todo-title">待办</h2>
      <div class="detail-grid">
        <StatCard
          v-for="code in ['1', '2', '3']"
          :key="code"
          :code="code"
          :label="STATUS[code].name"
          :count="statusCount(Number(code))"
          pending
          @click="show(code)"
        /></div
    ></template>
    <OverviewResults v-else :search="search" @back="show('')" />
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
#woo #overviewBody .panel-title:not(.result-header *) {
  font-size: 13px;
  color: var(--muted);
  font-weight: 500;
}
#woo #overviewBody :is(.systems-section .panel-header, .todo-title) {
  margin: 38px 0 14px;
}
#woo #addSystemBtn {
  color: var(--muted);
}
#woo #overviewBody :is(.system-grid, .detail-grid, .stats) {
  display: grid;
  gap: 20px 16px;
}
#woo #overviewBody .panel-title:not(.result-header *) {
  font-size: 13px;
  color: var(--muted);
  font-weight: 500;
}
#woo #overviewBody :is(.systems-section .panel-header, .todo-title) {
  margin: 38px 0 14px;
}
#woo #addSystemBtn {
  background: transparent;
  border: 0;
  color: var(--muted);
  font-size: 13px;
  min-height: 34px;
  padding: 6px 16px;
}
#woo #overviewBody :is(.system-grid, .detail-grid) {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
#woo #overviewBody .system-card {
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
}
.pending-label::before {
  content: "";
  background: currentColor;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.pending-1 {
  color: var(--green);
}
.pending-2 {
  color: var(--red);
}
.pending-3 {
  color: var(--cyan);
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
  #woo #overviewBody .system-card {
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
    gap: 4px;
  }
}
</style>
