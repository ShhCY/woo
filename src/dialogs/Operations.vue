<script setup lang="ts">
import { RadioGroupRoot, RadioGroupItem } from "reka-ui";

import Select from "../components/ui/Select.vue";

import Textarea from "../components/ui/Textarea.vue";
import CategoryTree from "./CategoryTree.vue";
import { reactive } from "vue";
import Frame from "./Frame.vue";
import TagChoices from "./TagChoices.vue";
import { closeModal, type Panel } from "../app/components/modal.ts";
import { ask, showToast } from "../app/components/feedback.ts";
import { batchActions, applyItems } from "../app/components/batch.ts";
import { statusChoices } from "../app/components/menu.ts";
import { db } from "../app/core/database.ts";
import { reasons, reasonName } from "../app/core/lifecycle.ts";
import { compareOrder } from "../app/core/model.ts";
import { getCategoryPath, getItemTags } from "../app/core/query.ts";
import { archive } from "../app/services/records.ts";
import { state } from "../app/state.ts";
import { STATUS } from "../app/config.ts";

const { panel: p } = defineProps<{
  panel: Extract<Panel, { kind: "archive" | "restore" | "batch" }>;
}>();
const items = p.items,
  item = items[0],
  op = p.kind === "batch" ? p.op : p.kind;
const editing = p.kind === "archive" && p.editing;
const title =
  op === "quantity"
    ? "修改数量"
    : op === "restore"
      ? "选择恢复分类"
      : editing
        ? "编辑归档"
        : batchActions[op] +
          (state.selection ? " · 已选 " + items.length + " 项" : "");
const saveId =
  (
    {
      quantity: "saveQty",
      archive: "saveArchive",
      restore: "restoreCategory",
    } as Record<string, string>
  )[op] || "saveBatch";
const f = reactive({
  archiveReason: reasonName(item.archiveReason) || reasons[0],
  archiveNote: item.archiveNote || "",
  archivedAt:
    item.archivedAt?.slice(0, 10) || new Date().toLocaleDateString("sv-SE"),
  quantity: item.quantity,
  tags: [] as string[],
  target: "",
  replacements: Object.create(null) as Record<string, string>,
});
const initial = JSON.stringify(f);
const used = new Set(items.flatMap((i) => getItemTags(i.id).map((t) => t.id)));
const tags = db.tagDefinitions.filter((t) => op !== "remove" || used.has(t.id));
const categories = (id: string) =>
  db.categories.filter((c) => c.systemId === id).sort(compareOrder);
async function submit() {
  if (p.kind === "restore") {
    if (items.some((i) => !f.replacements[i.id]))
      throw Error("请为每条记录选择分类，如无分类请先新建");
    p.finish(f.replacements);
    closeModal();
    return;
  }
  if (p.kind === "archive") {
    const { archiveReason, archiveNote, archivedAt } = f;
    if (
      !editing &&
      state.selection &&
      !(await ask(
        "确定归档 " +
          items.length +
          " 条记录，共 " +
          (items.length === 1
            ? f.quantity
            : items.reduce((sum, i) => sum + i.quantity, 0)) +
          " 件物品？可在归档中恢复。",
        "确认归档",
      ))
    )
      return;
    archive(
      items.map((i) => i.id),
      { archiveReason, archiveNote, archivedAt },
      !editing && items.length === 1 ? f.quantity : undefined,
      editing,
    );
    closeModal();
    state.selection = null;

    showToast("归档已保存");
    return;
  }
  if (op === "delete") {
    if (
      !(await ask(
        "确定将 " + items.length + " 条物品移入回收站吗？",
        "删除",
        true,
      ))
    )
      return;
  } else if (op === "quantity") {
    if (!Number.isSafeInteger(f.quantity) || f.quantity < 1)
      throw Error("数量必须为正整数");
  } else if (!f.tags.length && !f.target) throw Error("请至少选择一项");
  applyItems(
    items,
    op,
    op === "quantity"
      ? f.quantity
      : op === "status"
        ? Number(f.target)
        : op === "categoryId"
          ? f.target
          : f.tags,
  );
}
</script>
<template>
  <Frame
    :title="title"
    :save-id="saveId"
    :dirty="initial !== JSON.stringify(f)"
    :submit="submit"
    :action="
      op === 'restore' ? '恢复' : op === 'delete' ? '移入回收站' : '保存'
    "
  >
    <div class="form-grid" v-if="op === 'archive'">
      <label
        >原因<Select
          class="form-control"
          id="archiveReason"
          v-model="f.archiveReason"
          :options="reasons.map((r) => [r, r])"
      /></label>
      <label
        >归档日期<input
          id="archiveDate"
          class="form-control"
          type="date"
          required
          v-model="f.archivedAt"
      /></label>
      <label v-if="items.length === 1 && !editing"
        >归档数量<input
          id="archiveQty"
          class="form-control"
          type="number"
          min="1"
          :max="item.quantity"
          required
          v-model.number="f.quantity"
      /></label>
      <label
        >说明<Textarea
          class="form-control"
          id="archiveNote"
          v-model="f.archiveNote"
        />
      </label>
    </div>
    <template v-else-if="op === 'restore'"
      ><label v-for="row in items" :key="row.id"
        >{{ row.name
        }}<select
          class="form-control"
          :data-reassign="row.id"
          v-model="f.replacements[row.id]"
          required
        >
          <option value="">请选择</option>
          <option
            v-for="c in categories(row.systemId)"
            :key="c.id"
            :value="c.id"
          >
            {{ getCategoryPath(c.id) }}
          </option>
        </select></label
      ></template
    >
    <template v-else-if="op === 'quantity'"
      ><p>{{ item.name }}</p>
      <div class="stepper">
        <button
          type="button"
          class="btn"
          id="minusQty"
          aria-label="减少"
          @click="f.quantity = Math.max(1, f.quantity - 1)"
        >
          −</button
        ><input
          class="form-control"
          id="qty"
          type="number"
          min="1"
          required
          aria-label="数量"
          v-model.number="f.quantity"
        /><button
          type="button"
          class="btn"
          id="plusQty"
          aria-label="增加"
          @click="f.quantity++"
        >
          ＋
        </button>
      </div></template
    >
    <div v-else id="batchValue">
      <RadioGroupRoot
        v-if="op === 'status'"
        v-model="f.target"
        aria-label="物品状态"
        class="filter-options"
        ><RadioGroupItem
          class="tag-filter-option"
          v-for="[id, name] in statusChoices"
          :key="id"
          :value="id"
          ><span :class="['status', STATUS[id].className]">{{
            name
          }}</span></RadioGroupItem
        ></RadioGroupRoot
      >
      <CategoryTree
        v-else-if="op === 'categoryId'"
        :categories="categories(item.systemId)"
        :selected="f.target"
        @choose="f.target = $event"
      />
      <p v-else-if="op === 'delete'">物品将移入回收站，可恢复。</p>
      <TagChoices v-else :tags="tags" name="batchTag" v-model="f.tags" />
    </div>
  </Frame>
</template>
