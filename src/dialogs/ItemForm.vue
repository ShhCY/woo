<script setup lang="ts">
import { withInventoryWrite, db } from "../app/core/database.ts";

import { scrollMain } from "../composables/mainScroll";
import QuantityField from "../components/ui/QuantityField.vue";
import StatusBadge from "../components/shared/StatusBadge.vue";

import FormField from "../components/ui/FormField.vue";

import CreateButton from "../pages/CreateButton.vue";
import AttributeFields from "./AttributeFields.vue";

import Textarea from "../components/ui/Textarea.vue";
import Input from "../components/ui/Input.vue";
import { computed, reactive } from "vue";
import Frame from "./Frame.vue";
import TagChoices from "./TagChoices.vue";
import Scope from "./Scope.vue";
import { panels, closeModal, type Panel } from "../app/components/modal.ts";
import ChoiceField from "./ChoiceField.vue";
import { statusChoices } from "../app/components/menu.ts";
import { showToast } from "../app/components/feedback.ts";
import { openTagModal } from "../app/forms/tagForm.ts";
import {
  getItemAttributes,
  getItemTags,
  getApplicableAttributes,
  getCategoryPath,
} from "../app/core/query.ts";
import { validateAttributeValue } from "../app/core/validation.ts";
import {
  attributeSignature,
  findDuplicates,
  saveItem,
} from "../app/services/item.ts";
import { STATUS } from "../app/config.ts";
import {
  normalizeAvatarCharacter,
  isEmptyAttribute,
} from "../app/utils/format.ts";

import { state } from "../app/state.ts";
import { navigate } from "../app/router.ts";
const { panel } = defineProps<{ panel: Extract<Panel, { kind: "item" }> }>();
const item = panel.item,
  id = panel.copy ? null : (item?.id ?? null);
function valuesFor(key: string): Record<string, Value> {
  return Object.fromEntries(
    getItemAttributes(key).map((a) => [a.attributeId, a.value]),
  );
}
const form = reactive({
  name: item?.name ?? "",
  avatar: item?.avatar || "📦",
  quantity: panel.copy ? 1 : (item?.quantity ?? 1),
  status: item?.status ?? 0,
  system: panel.systemId,
  category: panel.categoryId,
  description: item?.description ?? "",
  tags: item ? getItemTags(item.id).map((t) => t.id) : [],
  values: item ? valuesFor(item.id) : ({} as Record<string, Value>),
});
const initial = JSON.stringify(form);
const attributes = computed(() =>
  getApplicableAttributes(form.system, form.category),
);
const tags = computed(() =>
  panels.value.length === 1 ? db.tagDefinitions : [],
);
const matches = computed(() =>
  findDuplicates(form.system, id, form.name).map((m) => {
    const stored = valuesFor(m.id);
    return {
      ...m,
      visible: Object.fromEntries(
        getApplicableAttributes(m.systemId, m.categoryId)
          .map((a) => [a.id, stored[a.id]])
          .filter(([, v]) => !isEmptyAttribute(v)),
      ),
    };
  }),
);
const values = computed(() =>
  Object.fromEntries(attributes.value.map((a) => [a.id, form.values[a.id]])),
);
async function save() {
  if (!form.name.trim() || !form.system) throw Error("请填写名称并选择系统");
  if (!Number.isSafeInteger(form.quantity) || form.quantity < 1)
    throw Error("数量必须为正整数");
  for (const a of attributes.value) {
    const value = form.values[a.id];
    if (isEmptyAttribute(value)) {
      if (a.required) throw Error("请填写必填属性：" + a.name);
      continue;
    }
    const error = validateAttributeValue(a, value);
    if (error) throw Error(a.name + "：" + error);
  }
  const saved = await withInventoryWrite(() =>
    saveItem(
      id,
      {
        name: form.name.trim(),
        avatar: normalizeAvatarCharacter(form.avatar),
        quantity: form.quantity,
        status: form.status,
        description: form.description.trim(),
        systemId: form.system,
        categoryId: form.category || null,
      },
      form.tags,
      values.value,
    ),
  );
  closeModal();
  if (state.page !== "system" || state.systemId !== saved.systemId) {
    await navigate("system", saved.systemId);
    Object.assign(state, {
      keyword: "",
      categoryId: null,
      categoryScope: "all",
      excludeTags: false,
      excludeStatus: false,
      statuses: [],
      tagIds: [],
    });
    scrollMain();
  }
  state.selectedItemId = saved.id;

  showToast(id ? "物品已更新" : "物品已新增");
}
</script>
<template>
  <Frame
    wide
    :title="id ? '编辑物品' : panel.copy ? '复制新增' : '新增物品'"
    :dirty="JSON.stringify(form) !== initial"
    :submit="save"
    save-id="saveItemBtn"
  >
    <div id="itemForm" class="form-grid">
      <label class="form-group"
        >物品名称<Input
          class="form-control"
          id="itemName"
          v-model.trim="form.name"
          required
      /></label>
      <label class="form-group"
        >物品头像<Input
          class="form-control emoji-avatar"
          id="itemAvatar"
          maxlength="32"
          v-model="form.avatar"
          @blur="form.avatar = normalizeAvatarCharacter(form.avatar)"
      /></label>
      <div
        id="duplicates"
        v-if="matches.length"
        class="sync-note full-width duplicate-notice"
        aria-live="polite"
      >
        本系统已有 {{ matches.length }} 条同名记录。可继续保存。
        <div v-for="m in matches" :key="m.id">
          {{ getCategoryPath(m.categoryId) || "未分类" }} × {{ m.quantity }} ·
          {{ STATUS[m.status].name }}
          {{ Object.values(m.visible).join("、") }}
          {{
            attributeSignature(m.visible) === attributeSignature(values)
              ? "（属性相同）"
              : ""
          }}
        </div>
      </div>
      <Scope
        prefix="item"
        v-model:system="form.system"
        v-model:category="form.category"
      />
      <div class="form-group">
        数量<QuantityField v-model="form.quantity" id="itemQuantity" />
      </div>
      <div class="form-group">
        状态<ChoiceField
          id="itemStatusButton"
          class="status-picker"
          label="状态"
          :aria-label="'物品状态，当前' + STATUS[form.status].name"
          status
          :entries="statusChoices"
          :model-value="form.status"
          @choose="form.status = Number($event)"
          ><StatusBadge :code="form.status"
        /></ChoiceField>
      </div>
      <FormField label="标签" class="full-width"
        ><template #action
          ><CreateButton
            id="createTagFromItem"
            label="新建标签"
            @click="openTagModal(null, (key) => form.tags.push(key))"
          /> </template
        ><TagChoices
          id="itemTagList"
          name="itemTag"
          :tags="tags"
          v-model="form.tags"
        />
      </FormField>
      <div
        id="dynamicAttributes"
        class="form-grid full-width"
        v-if="attributes.length"
      >
        <AttributeFields :attributes="attributes" :values="form.values" />
      </div>
      <label class="form-group full-width"
        >说明<Textarea
          id="itemDescription"
          class="form-control"
          v-model="form.description"
        />
      </label>
    </div>
  </Frame>
</template>

<style>
.duplicate-notice:not(:empty) {
  margin-top: var(--space-sm);
  padding: 10px;
  background: var(--yellow-bg);
  color: var(--yellow);
  font-size: var(--font-md);
  border-radius: var(--radius-md);
  overflow-wrap: anywhere;
}
.duplicate-notice details {
  margin-top: 6px;
}
</style>
