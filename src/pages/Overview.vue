<script setup lang="ts">
import OverviewResults from "./OverviewResults.vue";
import { Button } from "../components/ui/button";
import Empty from "../components/ui/Empty.vue";

import StatCard from "../components/shared/StatCard.vue";

import { routes } from "../routes.ts";

import Input from "../components/ui/Input.vue";
import CreateButton from "./CreateButton.vue";
import { Switch } from "../components/ui/switch";
import IconButton from "../components/ui/IconButton.vue";
import { Settings2, ChevronRight } from "@lucide/vue";
import { computed, useTemplateRef } from "vue";
import { searchFocus } from "../shell";
const searchInput = useTemplateRef<InstanceType<typeof Input>>("searchInput");
searchFocus.on(() => searchInput.value?.focusAndSelect());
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
  const switching = !!state.overviewList;
  void routes.push({
    replace: switching,
    name: "home",
    query: code ? { list: code } : {},
    state: {
      fromOverview: switching
        ? !!code && !!history.state?.fromOverview
        : !!code,
    },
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
      ref="searchInput"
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
  <div id="overviewBody" class="overview-body">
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
            ><Settings2 :size="20"
          /></IconButton>
        </div>
        <div class="panel-body system-grid-wrap">
          <div class="system-grid">
            <button
              class="system-card"
              v-for="s in systems"
              :key="s.id"
              :data-open-system="s.id"
              @click="navigate('system', s.id)"
            >
              <ChevronRight class="overview-arrow" :size="16" /><span
                class="system-card-name"
                :data-overflow="s.name"
                >{{ s.name }}</span
              ><span class="system-card-count"
                >{{ itemCount(s.id) }} 条记录</span
              >
            </button>
            <Empty v-if="!systems.length">
              暂无系统<Button variant="neutral" @click="manageSystems">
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
.system-grid-wrap {
  container: systems / inline-size;
}
.system-grid {
  display: grid;
  grid-auto-rows: 1fr;
}
.system-grid .empty {
  grid-column: 1/-1;
}
.system-card {
  min-width: 0;
  color: inherit;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  transition:
    background 0.15s,
    border-color 0.15s;
}
.system-card-name {
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.system-card-count {
  color: var(--muted);
  font-size: var(--font-sm);
  overflow-wrap: anywhere;
}
.global-search input[type="search"] {
  width: 100%;
  height: var(--control-height);
  padding: 0 110px 0 14px;
  border-radius: var(--radius-md);
}
@media (max-width: 1023px) {
  .system-card {
    min-width: 0;
    padding: 13px;
  }
}
@media (max-width: 767px) {
  .global-search input[type="search"] {
    padding-right: 10px;
    font-size: var(--input-mobile);
  }
  .global-search kbd {
    display: none;
  }
}
.global-search {
  position: relative;
  margin-bottom: 18px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.global-search input {
  flex: 1;
  min-width: 0;
  padding-right: 12px;
}
.global-search label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  font-size: 14px;
}
.global-search kbd {
  right: 12px;
  top: 50%;
  font-family: inherit;
  font-size: var(--font-sm);
  color: var(--muted);
  pointer-events: none;
  position: static;
  transform: none;
}
.systems-section .panel-header {
  margin: 22px 0 12px;
}
.todo-title {
  margin: 24px 0 12px;
}
[data-slot="switch"] {
  padding: 0;
  border: 1px solid transparent;
  box-sizing: border-box;
}

.overview-body {
  container-type: inline-size;
}
.overview-body :is(.system-grid, .detail-grid, .stats) {
  display: grid;
  gap: 20px 16px;
}
.overview-body .panel-title:not(.result-header *) {
  font-size: 13px;
  color: var(--muted);
  font-weight: 500;
}
.overview-body :is(.systems-section .panel-header, .todo-title) {
  margin: 38px 0 14px;
}
.overview-body :is(.system-grid, .detail-grid) {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.overview-body .system-card {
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
.overview-body .system-card-name {
  font-size: 15px;
  max-width: calc(100% - 22px);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.overview-body .system-card-count {
  font-size: 12px;
  margin: 0;
}
.overview-arrow {
  position: absolute;
  right: 10px;
  top: 13px;
  color: var(--subtle);
}
.stat-card .pending-label {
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
  .overview-body :is(.stats, .system-grid) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .overview-body :is(.stats, .system-grid, .detail-grid) {
    gap: 10px;
  }
  .overview-body :is(.systems-section .panel-header, .todo-title) {
    margin: 24px 0 10px;
  }
  .overview-body .system-card {
    min-height: 78px;
    padding: 12px;
  }
  .overview-body .detail-grid .overview-arrow {
    display: none;
  }
}
@container (max-width:360px) {
  .overview-body .detail-grid .stat-card {
    padding: 10px 7px;
  }
  .pending-label {
    gap: 4px;
  }
}
</style>
