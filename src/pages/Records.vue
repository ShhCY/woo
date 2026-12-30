<script setup lang="ts">
import { useUpdateGuard } from "../app/pwa/guards";

import Checkbox from "../components/ui/Checkbox.vue";

import { Button } from "../components/ui/button";
import Empty from "../components/ui/Empty.vue";

import ItemSummaryRow from "../components/shared/ItemSummaryRow.vue";
import { useRecords } from "../composables/useRecords";

import Select from "../components/ui/Select.vue";

import { searchFocus } from "../shell";
import Input from "../components/ui/Input.vue";
import MoreMenu from "./MoreMenu.vue";
import PageHeader from "./PageHeader.vue";
import { ref, watch, useTemplateRef } from "vue";
import {
  archiveDialog,
  inspectRecord,
  applyRecords,
} from "../app/forms/recordActions.ts";
import { db } from "../app/core/database.ts";
import { reasons, reasonName } from "../app/core/lifecycle.ts";
import { state } from "../app/state.ts";
const searchInput = useTemplateRef<InstanceType<typeof Input>>("searchInput");
searchFocus.on(() => searchInput.value?.focusAndSelect());
import SortButton from "../components/shared/SortButton.vue";
import RemovableChip from "../components/ui/RemovableChip.vue";
import {
  CollapsibleRoot,
  CollapsibleTrigger,
  CollapsibleContent,
} from "reka-ui";
import { shortDate, formatDetailDate } from "../app/utils/date.ts";
const trash = state.page === "trash";
const { date, all, keyword, system, reason, sort, rows } = useRecords(trash);
const selected = ref(new Set<string>());
useUpdateGuard(() => selected.value.size > 0, "selection");
watch([all, keyword, system, reason], () => selected.value.clear());
function apply(action: "restore" | "delete" | "purge", empty = false) {
  applyRecords(
    action,
    empty ? new Set(all.value.map((i) => i.id)) : new Set(selected.value),
    rows.value,
    trash,
  );
}
</script>
<template>
  <PageHeader :title="trash ? '回收站' : '归档'"
    ><MoreMenu
      v-if="trash"
      label="回收站更多操作"
      :actions="[
        {
          label: '清空回收站',
          danger: true,
          disabled: !all.length,
          run: () => apply('purge', true),
        },
      ]"
  /></PageHeader>
  <section class="records-section">
    <div>
      <CollapsibleRoot
        ><div class="record-toolbar">
          <Input
            class="field"
            type="search"
            placeholder="搜索物品"
            aria-label="搜索记录"
            id="recordSearch"
            ref="searchInput"
            v-model="keyword"
          />
          <CollapsibleTrigger class="field">筛选</CollapsibleTrigger
          ><SortButton
            compact
            v-model:order="sort"
            :record-label="trash ? '删除时间' : '归档时间'"
          />
        </div>
        <CollapsibleContent class="record-filters"
          ><Select
            class="field"
            aria-label="系统"
            id="recordSystem"
            v-model="system"
            :options="[
              ['', '全部系统'],
              ...db.systems.map((s): [string, string] => [s.id, s.name]),
            ]"
          />
          <Select
            class="field"
            aria-label="归档原因"
            id="recordReason"
            v-model="reason"
            :options="[
              ['', '全部原因'],
              ...reasons.map((r): [string, string] => [r, r]),
            ]"
          /> </CollapsibleContent
      ></CollapsibleRoot>
      <div class="record-chips" v-if="reason || system || keyword">
        <RemovableChip
          v-if="system"
          :label="db.systems.find((s) => s.id === system)?.name || '系统'"
          @click="system = ''"
        /><RemovableChip
          v-if="reason"
          :label="reason"
          @click="reason = ''"
        /><Button variant="neutral" @click="system = reason = keyword = ''"
          >清除</Button
        >
      </div>
      <p id="recordCount">
        {{ rows.length }} 条物品记录 · 共
        {{ rows.reduce((n, i) => n + i.quantity, 0) }} 件 · 已选
        {{ selected.size }} 条
      </p>
      <div class="actions">
        <label
          ><Checkbox
            id="recordAll"
            :model-value="
              selected.size > 0 && selected.size < rows.length
                ? 'indeterminate'
                : !!rows.length && selected.size === rows.length
            "
            @update:model-value="
              selected = new Set($event === true ? rows.map((i) => i.id) : [])
            "
          />全选</label
        >
        <Button
          variant="neutral"
          id="recordRestore"
          :disabled="!selected.size"
          @click="apply('restore')"
        >
          恢复
        </Button>
        <Button
          variant="danger"
          id="recordDelete"
          :disabled="!selected.size"
          @click="apply(trash ? 'purge' : 'delete')"
        >
          {{ trash ? "永久删除" : "移入回收站" }}
        </Button>
      </div>
      <div id="recordRows">
        <div class="management-row" v-for="i in rows" :key="i.id">
          <Checkbox
            :aria-label="'选择' + i.name"
            :data-record="i.id"
            :value="i.id"
            :model-value="selected.has(i.id)"
            @update:model-value="
              (v) => (v ? selected.add(i.id) : selected.delete(i.id))
            "
          />
          <ItemSummaryRow :item="i" record @inspect="inspectRecord(i)" />
          <span class="muted"
            >{{ reasonName(i.archiveReason) }}
            <time
              :datetime="date(i)"
              :data-date-tip="formatDetailDate(date(i))"
              >{{ shortDate(date(i)) }}</time
            >
            {{ i.archiveNote }}</span
          >
          <Button
            variant="neutral"
            v-if="!trash"
            class="small"
            @click="archiveDialog([i], true)"
          >
            编辑归档
          </Button>
        </div>
        <Empty v-if="!rows.length">{{
          all.length ? "未找到记录" : trash ? "回收站为空" : "暂无归档"
        }}</Empty>
      </div>
    </div>
  </section>
</template>
<style scoped>
.record-toolbar,
.record-filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 8px;
  align-items: center;
}
.record-toolbar :deep(.field) {
  min-width: 0;
  width: 100%;
}
.record-toolbar :deep(.item-sort) {
  width: auto;
  display: flex;
  align-items: center;
  gap: 4px;
}
.record-chips {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.record-filters {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.record-chips,
.record-filters {
  margin-top: 8px;
}
</style>

<style>
.records-section .management-row {
  flex-wrap: wrap;
}
.records-section .actions {
  align-items: center;
}
@media (max-width: 767px) {
  .record-filters {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .record-filters .field {
    min-width: 0;
    width: 100%;
    height: var(--control-height);
  }
}
.record-name {
  display: flex;
  align-items: center;
  gap: 8px;
  background: none;
  border: none;
  text-align: left;
  min-width: 0;
  color: var(--text);
}
.record-name > span:nth-child(2) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
