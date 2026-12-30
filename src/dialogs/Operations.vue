<script setup lang="ts">
import { withInventoryWrite, db } from "../app/core/database.ts";

import QuantityField from "../components/ui/QuantityField.vue";
import StatusBadge from "../components/shared/StatusBadge.vue";

import FormField from "../components/ui/FormField.vue";
import CreateButton from "../pages/CreateButton.vue";
import CategoryField from "./CategoryField.vue";

import { RadioGroupRoot, RadioGroupItem } from "reka-ui";

import Select from "../components/ui/Select.vue";

import Textarea from "../components/ui/Textarea.vue";
import Scope from "./Scope.vue";
import AttributeFields from "./AttributeFields.vue";
import {
  missingFields,
  moveItems,
  planMove,
  type Supplements,
} from "../app/services/move.ts";
import { reactive, computed } from "vue";
import Frame from "./Frame.vue";
import TagChoices from "./TagChoices.vue";
import { openModal, closeModal, type Panel } from "../app/components/modal.ts";
import { ask, showToast } from "../app/components/feedback.ts";
import { batchActions, applyItems } from "../app/components/batch.ts";
import { statusChoices } from "../app/components/menu.ts";
import { reasons, reasonName } from "../app/core/lifecycle.ts";
import { compareOrder } from "../app/core/model.ts";
import { getSystem, getCategoryPath, getItemTags } from "../app/core/query.ts";
import { archive } from "../app/services/records.ts";
import { state } from "../app/state.ts";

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
      ? "恢复物品"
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
  system: item.systemId,
  target: "",
  values: (op === "categoryId" || op === "restore"
    ? Object.fromEntries(items.map((i) => [i.id, Object.create(null)]))
    : {}) as Supplements,
  replacements: Object.fromEntries(
    items.map((i) => [
      i.id,
      db.categories.some((c) => c.id === i.categoryId)
        ? (i.categoryId ?? "")
        : "",
    ]),
  ),
});
const plan = computed(() =>
  op === "categoryId" && f.system
    ? planMove(items, f.system, f.target || null)
    : null,
);
const missing = computed(() => plan.value?.rows.filter((r) => r.fields.length));
const initial = JSON.stringify(f);
const used = new Set(items.flatMap((i) => getItemTags(i.id).map((t) => t.id)));
const tags = db.tagDefinitions.filter((t) => op !== "remove" || used.has(t.id));
const categories = (id: string) =>
  db.categories.filter((c) => c.systemId === id).sort(compareOrder);
async function submit() {
  if (p.kind === "restore") {
    await p.finish(f.replacements, f.values);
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
    await withInventoryWrite(() =>
      archive(
        items.map((i) => i.id),
        { archiveReason, archiveNote, archivedAt },
        !editing && items.length === 1 ? f.quantity : undefined,
        editing,
      ),
    );
    closeModal();
    state.selection = null;

    showToast("已保存");
    return;
  }
  if (op === "categoryId") {
    const count = plan.value?.rows.length;
    if (!plan.value) throw Error("请选择目标系统和分类");
    if (!count) throw Error("所选物品已在目标分类");
    const warning = plan.value.duplicates
      ? "其中 " + plan.value.duplicates + " 条与其他物品同名，将分别保留。"
      : "";
    const skip = items.length - count;
    if (
      !(await ask(
        "将 " +
          count +
          " 条记录移动到「" +
          getSystem(f.system)?.name +
          " / " +
          (getCategoryPath(f.target) || "未分类") +
          "」？" +
          (skip ? "跳过 " + skip + " 条已在此分类的记录。" : "") +
          warning,
        "确认移动",
      ))
    )
      return;
    await withInventoryWrite(() =>
      moveItems(items, f.system, f.target || null, f.values),
    );
    closeModal();
    state.selection = null;
    showToast("已移动 " + count + " 条记录");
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
  await applyItems(
    items,
    op,
    op === "quantity"
      ? f.quantity
      : op === "status"
        ? Number(f.target)
        : f.tags,
  );
}
</script>
<template>
  <Frame
    :title="title"
    :save-id="saveId"
    :destructive="op === 'delete'"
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
      <div v-if="items.length === 1 && !editing">
        归档数量<QuantityField
          id="archiveQty"
          :max="item.quantity"
          v-model="f.quantity"
        />
      </div>
      <label
        >说明<Textarea
          class="form-control"
          id="archiveNote"
          v-model="f.archiveNote"
        />
      </label>
    </div>
    <template v-else-if="op === 'restore'"
      ><section v-for="row in items" :key="row.id" class="move-values">
        <FormField
          :label="row.name + ' · 恢复分类'"
          :target="'restore-' + row.id"
          ><template #action
            ><CreateButton
              label="新建分类"
              @click="
                openModal({
                  kind: 'definition',
                  type: 'category',
                  id: null,
                  systemId: row.systemId,
                  afterCreate: (id) => (f.replacements[row.id] = id),
                })
              " /></template
          ><CategoryField
            :id="'restore-' + row.id"
            :categories="categories(row.systemId)"
            v-model="f.replacements[row.id]"
            empty="未分类"
            :data-reassign="row.id" /></FormField
        ><AttributeFields
          v-if="!(row.deletedAt && row.archivedAt)"
          :attributes="missingFields(row, f.replacements[row.id])"
          :values="f.values[row.id]"
        /></section
    ></template>
    <template v-else-if="op === 'quantity'"
      ><p>{{ item.name }}</p>
      <QuantityField v-model="f.quantity" id="qty"
    /></template>
    <div v-else id="batchValue">
      <RadioGroupRoot
        v-if="op === 'status'"
        v-model="f.target"
        aria-label="物品状态"
        class="filter-options"
        ><RadioGroupItem
          class="choice-chip"
          v-for="[id, name] in statusChoices"
          :key="id"
          :value="id"
          ><StatusBadge :code="id" :label="name" /></RadioGroupItem
      ></RadioGroupRoot>
      <template v-else-if="op === 'categoryId'"
        ><div class="form-grid">
          <Scope
            prefix="move"
            v-model:system="f.system"
            v-model:category="f.target"
          />
        </div>
        <section
          class="move-values"
          v-for="{ item: row, fields } in missing"
          :key="row.id"
        >
          <strong>{{ row.name }}</strong>
          <div class="form-grid">
            <AttributeFields :attributes="fields" :values="f.values[row.id]" />
          </div></section
      ></template>
      <p v-else-if="op === 'delete'">物品将移入回收站，可恢复。</p>
      <TagChoices v-else :tags="tags" name="batchTag" v-model="f.tags" />
    </div>
  </Frame>
</template>

<style>
.move-values {
  margin-top: 16px;
}
</style>
