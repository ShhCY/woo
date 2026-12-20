<script setup lang="ts">
import Frame from "./Frame.vue";
import { computed, ref } from "vue";
import { panels, openModal } from "../app/components/modal.ts";
import { db, updateDB } from "../app/core/database.ts";
import { compareOrder, touch } from "../app/core/model.ts";
import { deleteCategory } from "../app/forms/categoryForm.ts";
import { deleteSystem } from "../app/forms/systemForm.ts";
import { render } from "../app/view.ts";
import { revision } from "../page.ts";
const { systemId } = defineProps<{ systemId?: string }>();
const folded = ref(new Set<string>());
const rows = computed(() => {
  void revision.value;
  void panels.value;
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
let drag = -1;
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
  render();
}
</script>
<template>
  <Frame :title="systemId ? '管理分类' : '管理系统'" wide>
    <div
      class="order-row"
      v-for="(r, i) in rows"
      :key="r.id"
      :draggable="!systemId"
      @dragstart="drag = i"
      @dragend="drag = -1"
      @dragover.prevent
      @drop.prevent="move(drag, i)"
      :style="{
        paddingLeft: Math.min(4, r.depth) * 12 + 'px',
        flexWrap: 'wrap',
      }"
    >
      <button
        v-if="r.branch"
        type="button"
        class="icon-btn"
        :aria-expanded="!folded.has(r.id)"
        aria-label="切换子分类"
        @click="folded.has(r.id) ? folded.delete(r.id) : folded.add(r.id)"
      >
        {{ folded.has(r.id) ? "▸" : "▾" }}
      </button>
      <span>{{ r.name }}</span>
      <template v-if="!systemId"
        ><button
          type="button"
          class="btn small"
          aria-label="上移"
          :disabled="i === 0"
          @click="move(i, i - 1)"
        >
          ↑</button
        ><button
          type="button"
          class="btn small"
          aria-label="下移"
          :disabled="i === rows.length - 1"
          @click="move(i, i + 1)"
        >
          ↓
        </button></template
      >
      <button type="button" v-else class="btn small" @click="edit(null, r.id)">
        新增子分类
      </button>
      <button type="button" class="btn small" @click="edit(r.id)">编辑</button
      ><button
        type="button"
        class="btn small danger"
        @click="systemId ? deleteCategory(r.id) : deleteSystem(r.id)"
      >
        删除
      </button>
    </div>
    <div class="empty" v-if="!rows.length">
      暂无{{ systemId ? "分类" : "系统" }}
    </div>
    <template #footer
      ><button
        type="button"
        class="btn primary"
        :id="systemId ? 'newCategory' : 'newSystem'"
        @click="edit()"
      >
        新建{{ systemId ? "分类" : "系统" }}
      </button></template
    ></Frame
  >
</template>
