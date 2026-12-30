<script setup lang="ts">
import { withInventoryWrite, db } from "../app/core/database.ts";

import Checkbox from "../components/ui/Checkbox.vue";

import Select from "../components/ui/Select.vue";

import Textarea from "../components/ui/Textarea.vue";
import Input from "../components/ui/Input.vue";
import { reactive, computed, watch } from "vue";
import Frame from "./Frame.vue";
import CategoryField from "./CategoryField.vue";
import Scope from "./Scope.vue";
import { closeModal, type Panel } from "../app/components/modal.ts";
import { ask, showToast } from "../app/components/feedback.ts";
import {
  getCategory,
  getTag,
  getAttribute,
  getSystem,
  getDescendantCategoryIds,
} from "../app/core/query.ts";
import { nextOrder, compareOrder } from "../app/core/model.ts";
import { saveTag } from "../app/services/tag.ts";
import { saveAttribute } from "../app/services/attribute.ts";
import { saveSystem } from "../app/services/system.ts";
import { saveCategory } from "../app/services/category.ts";

const { panel: p } = defineProps<{
  panel: Extract<Panel, { kind: "definition" }>;
}>();
const { type, id } = p;
const label = {
  tag: "标签",
  system: "系统",
  category: "分类",
  attribute: "属性",
}[type];
const prefix = type === "attribute" ? "attr" : type;
const attr = type === "attribute" ? getAttribute(id) : undefined,
  cat = type === "category" ? getCategory(id) : undefined,
  tag = type === "tag" ? getTag(id) : undefined;
const entity = attr || cat || (type === "system" ? getSystem(id) : undefined);
const types = {
  TEXT: "文本",
  NUMBER: "数字",
  DATE: "日期",
  BOOLEAN: "布尔",
  SELECT: "单选",
  MULTI_SELECT: "多选",
};
const parent = cat?.parentId || p.parentId || "";
const blocked = new Set(id && cat ? getDescendantCategoryIds(id) : []);
const categories = db.categories
  .filter((c) => c.systemId === p.systemId && !blocked.has(c.id))
  .sort(compareOrder);
const orderFor = (key: string) =>
  nextOrder(
    type === "system"
      ? db.systems
      : type === "attribute"
        ? db.attributeDefinitions
        : categories.filter((c) => c.parentId === (key || null)),
  );
const f = reactive({
  name: tag?.name || entity?.name || "",
  color: tag?.color || "#6384df",
  description: entity?.description || "",
  order: entity?.order ?? orderFor(parent),
  parent,
  system: attr?.systemId || "",
  category: attr?.categoryId || "",
  dataType: attr?.dataType || "TEXT",
  required: attr?.required || false,
  options: attr?.options?.join("\n") || "",
});
const initial = JSON.stringify(f);
const enumeration = computed(() =>
  ["SELECT", "MULTI_SELECT"].includes(f.dataType),
);
watch(
  () => f.parent,
  (key, old) => {
    if (!id && f.order === orderFor(old)) f.order = orderFor(key);
  },
);
async function save() {
  let created: string | undefined;
  const name = f.name.trim(),
    order = f.order,
    description = f.description.trim();
  if (!name) throw Error("请输入" + label + "名称");
  if (type !== "tag" && !Number.isSafeInteger(order))
    throw Error("排序必须为整数");
  if (type === "tag") {
    if (db.tagDefinitions.some((t) => t.name === name && t.id !== id))
      throw Error("标签名称不能重复");
    created = await withInventoryWrite(() => saveTag(id, name, f.color));
  } else if (type === "system") {
    if (db.systems.some((s) => s.name === name && s.id !== id))
      throw Error("系统名称不能重复");
    created = await withInventoryWrite(() =>
      saveSystem(id, { name, description, order }),
    );
  } else if (type === "category") {
    const parentId = f.parent || null;
    if (!p.systemId || (parentId && blocked.has(parentId)))
      throw Error("分类层级无效");
    if (
      db.categories.some(
        (c) =>
          c.systemId === p.systemId &&
          c.parentId === parentId &&
          c.name === name &&
          c.id !== id,
      )
    )
      throw Error("同一上级分类下不能存在同名分类");
    created = await withInventoryWrite(() =>
      saveCategory(id, {
        name,
        order,
        description,
        parentId,
        systemId: p.systemId!,
      }),
    );
  } else {
    const options = enumeration.value
      ? f.options
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    if (enumeration.value && !options.length)
      throw Error("请至少设置一个枚举选项");
    if (new Set(options).size !== options.length)
      throw Error("枚举选项不能重复");
    if (
      attr &&
      f.dataType !== attr.dataType &&
      db.itemAttributes.some((a) => a.attributeId === id) &&
      !(await ask(
        "属性已被使用，修改类型可能导致不兼容。仍要继续吗？",
        "继续修改",
      ))
    )
      return;
    await withInventoryWrite(() =>
      saveAttribute(id, {
        name,
        order,
        description,
        options,
        dataType: f.dataType,
        required: f.required,
        systemId: f.system || null,
        categoryId: f.category || null,
      }),
    );
  }
  closeModal();
  if (!id && created) p.afterCreate?.(created);

  showToast(label + "已保存");
}
</script>
<template>
  <Frame
    :title="(id ? '编辑' : '新建') + label"
    :submit="save"
    :dirty="initial !== JSON.stringify(f)"
    :save-id="'save' + type[0].toUpperCase() + type.slice(1) + 'Btn'"
  >
    <div class="form-grid">
      <label class="form-group"
        >{{ label }}名称<Input
          class="form-control"
          :id="type === 'tag' ? 'tagTitle' : prefix + 'Name'"
          v-model="f.name"
          required
      /></label>
      <label v-if="type === 'tag'" class="form-group"
        >标签颜色<input
          class="form-control"
          id="tagColor"
          type="color"
          v-model="f.color"
      /></label>
      <template v-else>
        <label class="form-group"
          >排序<input
            class="form-control"
            :id="prefix + 'Sort'"
            type="number"
            step="1"
            v-model.number="f.order"
            required
        /></label>
        <label v-if="type === 'category'" class="form-group"
          >上级分类<CategoryField
            id="categoryParentButton"
            empty="顶级分类"
            :categories="categories"
            v-model="f.parent"
        /></label>
        <template v-if="type === 'attribute'">
          <label class="form-group"
            >类型<Select
              id="attrType"
              class="form-control"
              v-model="f.dataType"
              :options="Object.entries(types)" /></label
          ><label
            ><Checkbox id="attrRequired" v-model="f.required" />必填</label
          >
          <Scope
            prefix="attr"
            optional
            v-model:system="f.system"
            v-model:category="f.category"
          />
          <label class="form-group" v-if="enumeration"
            >选项（每行一项）<Textarea
              class="form-control"
              id="attrOptions"
              v-model="f.options"
            />
          </label>
        </template>
        <label class="form-group full-width"
          >说明<Textarea
            class="form-control"
            :id="prefix + 'Description'"
            v-model="f.description"
          />
        </label>
      </template></div
  ></Frame>
</template>
