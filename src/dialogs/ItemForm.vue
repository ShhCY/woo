<script setup lang="ts">
import Textarea from "../components/ui/Textarea.vue";
import Input from "../components/ui/Input.vue";
import { computed, reactive } from "vue";
import Frame from "./Frame.vue";
import TagChoices from "./TagChoices.vue";
import Scope from "./Scope.vue";
import { panels, closeModal, type Panel } from "../app/components/modal.ts";
import { statusPopup } from "../app/components/menu.ts";
import { showToast } from "../app/components/feedback.ts";
import { openTagModal } from "../app/forms/tagForm.ts";
import { db } from "../app/core/database.ts";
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
import { normalizeAvatarCharacter } from "../app/utils/format.ts";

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
const matches = computed(() => findDuplicates(form.system, id, form.name));
const values = computed(() =>
  Object.fromEntries(attributes.value.map((a) => [a.id, form.values[a.id]])),
);
async function save() {
  if (!form.name.trim() || !form.system || !form.category)
    throw Error("请填写名称并选择系统和分类");
  if (!Number.isSafeInteger(form.quantity) || form.quantity < 1)
    throw Error("数量必须为正整数");
  for (const a of attributes.value) {
    const value = form.values[a.id];
    if (
      value == null ||
      value === "" ||
      (Array.isArray(value) && !value.length)
    ) {
      if (a.required) throw Error("请填写必填属性：" + a.name);
      continue;
    }
    const error = validateAttributeValue(a, value);
    if (error) throw Error(a.name + "：" + error);
  }
  const saved = saveItem(
    id,
    {
      name: form.name.trim(),
      avatar: normalizeAvatarCharacter(form.avatar),
      quantity: form.quantity,
      status: form.status,
      description: form.description.trim(),
      systemId: form.system,
      categoryId: form.category,
    },
    form.tags,
    values.value,
  );
  closeModal();
  if (state.page !== "system" || state.systemId !== saved.systemId) {
    await navigate("system", saved.systemId);
    Object.assign(state, {
      keyword: "",
      categoryId: null,
      statuses: [],
      tagIds: [],
    });
    document.querySelector(".main")?.scrollTo(0, 0);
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
        style="grid-column: 1/-1"
        class="sync-note"
        aria-live="polite"
      >
        当前系统已有 {{ matches.length }} 条同名记录。可继续保存。
        <div v-for="m in matches" :key="m.id">
          {{ getCategoryPath(m.categoryId) }} × {{ m.quantity }} ·
          {{ STATUS[m.status].name }}
          {{ Object.values(valuesFor(m.id)).join("、") }}
          {{
            attributeSignature(valuesFor(m.id)) === attributeSignature(values)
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
      <label class="form-group"
        >数量<input
          class="form-control"
          id="itemQuantity"
          type="number"
          min="1"
          step="1"
          v-model.number="form.quantity"
          required
      /></label>
      <div class="form-group">
        状态<button
          type="button"
          class="form-control"
          id="itemStatusButton"
          aria-haspopup="menu"
          @click="
            statusPopup(
              $event.currentTarget,
              form.status,
              (v) => (form.status = v),
            )
          "
        >
          <span :class="['status', STATUS[form.status].className]">{{
            STATUS[form.status].name
          }}</span>
        </button>
      </div>
      <div style="grid-column: 1/-1">
        标签<TagChoices
          id="itemTagList"
          name="itemTag"
          :tags="tags"
          v-model="form.tags"
        /><button
          type="button"
          id="createTagFromItem"
          class="btn small"
          @click="openTagModal()"
        >
          新建标签
        </button>
      </div>
      <div
        id="dynamicAttributes"
        class="form-grid"
        style="grid-column: 1/-1"
        v-if="attributes.length"
      >
        <label class="form-group" v-for="a in attributes" :key="a.id"
          >{{ a.name }}{{ a.required ? " *" : "" }}
          <select
            v-if="['SELECT', 'MULTI_SELECT', 'BOOLEAN'].includes(a.dataType)"
            class="form-control attr-input"
            :multiple="a.dataType === 'MULTI_SELECT'"
            :data-attr="a.id"
            v-model="form.values[a.id]"
          >
            <option v-if="a.dataType !== 'MULTI_SELECT'" value="">
              请选择
            </option>
            <template v-if="a.dataType === 'BOOLEAN'"
              ><option value="true">是</option>
              <option value="false">否</option></template
            >
            <option v-else v-for="o in a.options" :key="o" :value="o">
              {{ o }}
            </option>
          </select>
          <input
            v-else
            class="form-control attr-input"
            :data-attr="a.id"
            :type="a.dataType.toLowerCase()"
            step="any"
            v-model="form.values[a.id]"
          />
        </label>
      </div>
      <label class="form-group" style="grid-column: 1/-1"
        >说明<Textarea
          id="itemDescription"
          class="form-control"
          v-model="form.description"
        />
      </label>
    </div>
  </Frame>
</template>
