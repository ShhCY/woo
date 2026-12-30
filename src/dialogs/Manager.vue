<script setup lang="ts">
import { withInventoryWrite, db, updateDB } from "../app/core/database.ts";

import Empty from "../components/ui/Empty.vue";

import CategoryTree from "./CategoryTree.vue";
import { VueDraggable } from "vue-draggable-plus";
import { GripVertical } from "@lucide/vue";

import Frame from "./Frame.vue";
import { computed } from "vue";
import MoreMenu from "../pages/MoreMenu.vue";
import CreateButton from "../pages/CreateButton.vue";
import { current } from "../app/core/lifecycle.ts";
import { getDescendantCategoryIds } from "../app/core/query.ts";
import { openModal } from "../app/components/modal.ts";
import { compareOrder, touch } from "../app/core/model.ts";
import { deleteCategory } from "../app/forms/categoryForm.ts";
import { deleteSystem } from "../app/forms/systemForm.ts";

const { systemId } = defineProps<{ systemId?: string }>();
const categories = computed(() =>
  db.categories.filter((c) => c.systemId === systemId),
);
const rows = computed(() => db.systems.slice().sort(compareOrder));
function edit(id: string | null = null, parentId?: string) {
  openModal({
    kind: "definition",
    type: systemId ? "category" : "system",
    id,
    systemId,
    parentId,
  });
}
const counts = computed(() => {
  const totals = new Map<string, { records: number; quantity: number }>();
  for (const i of db.items.filter(current)) {
    const key = systemId ? i.categoryId : i.systemId;
    if (key === null) continue;
    const t = totals.get(key) ?? { records: 0, quantity: 0 };
    t.records++;
    t.quantity += i.quantity;
    totals.set(key, t);
  }
  return totals;
});
function count(id: string) {
  let n = 0,
    q = 0;
  for (const k of systemId ? getDescendantCategoryIds(id) : [id]) {
    const r = counts.value.get(k);
    if (r) {
      n += r.records;
      q += r.quantity;
    }
  }
  return n + " 条 · " + q + " 件";
}
function actions(id: string, i: number) {
  return [
    { label: "编辑", run: () => edit(id) },
    ...(systemId
      ? [{ label: "新增子分类", run: () => edit(null, id) }]
      : [
          { label: "上移", disabled: i === 0, run: () => move(i, i - 1) },
          {
            label: "下移",
            disabled: i === rows.value.length - 1,
            run: () => move(i, i + 1),
          },
        ]),
    {
      label: "删除",
      danger: true,
      run: () => (systemId ? deleteCategory(id) : deleteSystem(id)),
    },
  ];
}

async function move(from: number, to: number) {
  if (systemId || from < 0 || to < 0 || to >= rows.value.length || from === to)
    return;
  const ids = rows.value.map((s) => s.id);
  ids.splice(to, 0, ...ids.splice(from, 1));
  await withInventoryWrite(() =>
    updateDB((d) => {
      for (const s of d.systems) {
        const order = ids.indexOf(s.id) + 1;
        if (s.order !== order) {
          s.order = order;
          touch(s);
        }
      }
    }),
  );
}
</script>
<template>
  <Frame :title="systemId ? '管理分类' : '管理系统'" wide>
    <CategoryTree v-if="systemId" mode="manage" :categories="categories"
      ><template #count="{ row }"
        ><small>{{ count(row.id) }}</small></template
      ><template #actions="{ row }"
        ><MoreMenu
          :label="row.name + '更多操作'"
          :actions="actions(row.id, 0)" /></template></CategoryTree
    ><VueDraggable
      v-else
      :model-value="rows"
      handle=".grip"
      :disabled="!!systemId"
      :animation="140"
      @end="move($event.oldIndex ?? -1, $event.newIndex ?? -1)"
      ><div class="order-row" v-for="(r, i) in rows" :key="r.id">
        <GripVertical class="grip" :size="20" aria-hidden="true" />
        <span class="manager-name"
          >{{ r.name }}<small class="muted">{{ count(r.id) }}</small></span
        >
        <MoreMenu :label="r.name + '更多操作'" :actions="actions(r.id, i)" />
      </div>
    </VueDraggable>
    <Empty v-if="systemId ? !categories.length : !rows.length">
      暂无{{ systemId ? "分类" : "系统" }}
    </Empty>
    <template #header
      ><CreateButton
        :id="systemId ? 'newCategory' : 'newSystem'"
        :label="systemId ? '新建分类' : '新建系统'"
        @click="edit()" /></template
  ></Frame>
</template>

<style>
.order-row {
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 10px 0;
}
.order-row span:not(.category-tree-toggle) {
  flex: 1;
  overflow-wrap: anywhere;
}
.manager-name {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  text-align: left;
}
.manager-name small {
  display: block;
  margin-top: 4px;
  font-size: 12px;
}
.grip {
  cursor: grab;
  color: var(--muted);
  touch-action: none;
}
</style>
