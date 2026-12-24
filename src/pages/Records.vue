<script setup lang="ts">
import ItemAvatar from "./ItemAvatar.vue";

import Select from "../components/ui/Select.vue";

import Input from "../components/ui/Input.vue";
import MoreMenu from "./MoreMenu.vue";
import PageHeader from "./PageHeader.vue";
import { ref, computed, watch } from "vue";
import {
  archiveDialog,
  inspectRecord,
  applyRecords,
} from "../app/forms/recordActions.ts";
import { db } from "../app/core/database.ts";
import { reasons, reasonName } from "../app/core/lifecycle.ts";
import { state } from "../app/state.ts";
import { formatDate } from "../app/utils/date.ts";
const trash = state.page === "trash";
const date = (i: Item) => (trash ? i.deletedAt : i.archivedAt) ?? "";
const all = computed(() =>
  db.items.filter((i) => date(i) && (trash || !i.deletedAt)),
);
const keyword = ref(""),
  system = ref(""),
  reason = ref(""),
  sort = ref(0);
const selected = ref(new Set<string>());
const rows = computed(() =>
  all.value
    .filter(
      (i) =>
        [
          i.name,
          i.description,
          i.archiveNote,
          i.archiveReason,
          reasonName(i.archiveReason),
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword.value.trim().toLowerCase()) &&
        (!system.value || i.systemId === system.value) &&
        (!reason.value || reasonName(i.archiveReason) === reason.value),
    )
    .sort((a, b) =>
      sort.value === 2
        ? a.name.localeCompare(b.name)
        : date(a).localeCompare(date(b)) * (sort.value === 1 ? 1 : -1),
    ),
);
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
      <div class="actions record-filters">
        <Input
          class="field"
          type="search"
          placeholder="搜索物品"
          aria-label="搜索记录"
          id="recordSearch"
          v-model="keyword"
        />
        <Select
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
        />
        <Select
          class="field"
          aria-label="排序"
          id="recordSort"
          :model-value="String(sort)"
          @update:model-value="sort = Number($event)"
          :options="[
            ['0', '最新优先'],
            ['1', '最早优先'],
            ['2', '名称'],
          ]"
        />
      </div>
      <p id="recordCount">
        {{ rows.length }} 条物品记录 · 共
        {{ rows.reduce((n, i) => n + i.quantity, 0) }} 件 · 已选
        {{ selected.size }} 条
      </p>
      <div class="actions">
        <label
          ><input
            type="checkbox"
            id="recordAll"
            :checked="rows.length > 0 && selected.size === rows.length"
            :indeterminate="selected.size > 0 && selected.size < rows.length"
            @change="
              selected = new Set(
                ($event.target as HTMLInputElement).checked
                  ? rows.map((i) => i.id)
                  : [],
              )
            "
          />
          全选</label
        >
        <button
          class="btn"
          id="recordRestore"
          :disabled="!selected.size"
          @click="apply('restore')"
        >
          恢复
        </button>
        <button
          class="btn danger"
          id="recordDelete"
          :disabled="!selected.size"
          @click="apply(trash ? 'purge' : 'delete')"
        >
          {{ trash ? "永久删除" : "移入回收站" }}
        </button>
      </div>
      <div id="recordRows">
        <div class="management-row" v-for="i in rows" :key="i.id">
          <input
            type="checkbox"
            :aria-label="'选择' + i.name"
            :data-record="i.id"
            :value="i.id"
            v-model="selected"
          />
          <button
            class="record-name"
            :data-inspect="i.id"
            @click="inspectRecord(i)"
          >
            <ItemAvatar :item="i" /><span>{{ i.name }}</span> × {{ i.quantity }}
          </button>
          <span class="muted"
            >{{ reasonName(i.archiveReason) }} {{ formatDate(date(i)) }}
            {{ i.archiveNote }}</span
          >
          <button
            v-if="!trash"
            class="btn small"
            @click="archiveDialog([i], true)"
          >
            编辑归档
          </button>
        </div>
        <div class="empty" v-if="!rows.length">暂无符合条件的记录</div>
      </div>
    </div>
  </section>
</template>
