<script setup lang="ts">
import { VueDraggable } from "vue-draggable-plus";
import { GripVertical } from "lucide-vue-next";

import Frame from "./Frame.vue";
import { computed, ref } from "vue";
import MoreMenu from "../pages/MoreMenu.vue";
import CreateButton from "../pages/CreateButton.vue";
import { current } from "../app/core/lifecycle.ts";
import { getDescendantCategoryIds } from "../app/core/query.ts";
import { openModal } from "../app/components/modal.ts";
import { db, updateDB } from "../app/core/database.ts";
import { compareOrder, touch } from "../app/core/model.ts";
import { deleteCategory } from "../app/forms/categoryForm.ts";
import { deleteSystem } from "../app/forms/systemForm.ts";

const { systemId } = defineProps<{ systemId?: string }>();
const folded = ref(new Set<string>());
const rows = computed(() => {
  if (!systemId)
    return db.systems
      .slice()
      .sort(compareOrder)
      .map((s) => ({ ...s, depth: 0, branch: false }));
  const all = db.categories
    .filter((c) => c.systemId === systemId)
    .sort(compareOrder);
  const result: (Category & { depth: number; branch: boolean })[] = [];
  function visit(parent: string | null, depth: number) {
    for (const c of all.filter((x) => x.parentId === parent)) {
      result.push({
        ...c,
        depth,
        branch: all.some((x) => x.parentId === c.id),
      });
      if (!folded.value.has(c.id)) visit(c.id, depth + 1);
    }
  }
  visit(null, 0);
  return result;
});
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

function move(from: number, to: number) {
  if (systemId || from < 0 || to < 0 || to >= rows.value.length || from === to)
    return;
  const ids = rows.value.map((s) => s.id);
  ids.splice(to, 0, ...ids.splice(from, 1));
  updateDB((d) => {
    for (const s of d.systems) {
      const order = ids.indexOf(s.id) + 1;
      if (s.order !== order) {
        s.order = order;
        touch(s);
      }
    }
  });
}
</script>
<template>
  <Frame :title="systemId ? '管理分类' : '管理系统'" wide>
    <VueDraggable
      :model-value="rows"
      handle=".grip"
      :disabled="!!systemId"
      :animation="140"
      @end="move($event.oldIndex ?? -1, $event.newIndex ?? -1)"
      ><div
        class="order-row"
        v-for="(r, i) in rows"
        :key="r.id"
        :style="{
          paddingLeft: Math.min(4, r.depth) * 12 + 'px',
          flexWrap: 'wrap',
        }"
      >
        <GripVertical
          v-if="!systemId"
          class="grip"
          :size="18"
          aria-hidden="true"
        /><button
          v-if="r.branch"
          type="button"
          class="icon-btn"
          :aria-expanded="!folded.has(r.id)"
          aria-label="切换子分类"
          @click="folded.has(r.id) ? folded.delete(r.id) : folded.add(r.id)"
        >
          {{ folded.has(r.id) ? "▸" : "▾" }}
        </button>
        <span class="manager-name"
          >{{ r.name }}<small class="muted">{{ count(r.id) }}</small></span
        >
        <MoreMenu :label="r.name + '更多操作'" :actions="actions(r.id, i)" />
      </div>
    </VueDraggable>
    <div class="empty" v-if="!rows.length">
      暂无{{ systemId ? "分类" : "系统" }}
    </div>
    <template #header
      ><CreateButton
        :id="systemId ? 'newCategory' : 'newSystem'"
        :label="systemId ? '新建分类' : '新建系统'"
        @click="edit()" /></template
  ></Frame>
</template>
