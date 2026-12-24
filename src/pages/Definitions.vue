<script setup lang="ts">
import { Button } from "../components/ui/button";
import Empty from "../components/ui/Empty.vue";

import MoreMenu from "./MoreMenu.vue";

import CreateButton from "./CreateButton.vue";
import { computed } from "vue";
import PageHeader from "./PageHeader.vue";
import { db } from "../app/core/database.ts";
import { compareOrder } from "../app/core/model.ts";
import { getCategoryPath, getSystem } from "../app/core/query.ts";
import { openTagModal, deleteTag } from "../app/forms/tagForm.ts";
import {
  openAttributeModal,
  deleteAttribute,
} from "../app/forms/attributeForm.ts";
import { state } from "../app/state.ts";
const tags = state.page === "tags";
const name = tags ? "标签" : "属性";
const edit = tags ? openTagModal : openAttributeModal;
const remove = tags ? deleteTag : deleteAttribute;
const rows = computed(() =>
  tags ? db.tagDefinitions : db.attributeDefinitions.slice().sort(compareOrder),
);
const types: Record<string, string> = {
  TEXT: "文本",
  NUMBER: "数字",
  DATE: "日期",
  BOOLEAN: "布尔",
  SELECT: "单选",
  MULTI_SELECT: "多选",
};
function description(row: TagDefinition | Attribute) {
  if ("color" in row)
    return (
      "关联 " +
      db.itemTags.filter((t) => t.tagId === row.id).length +
      " 条物品记录"
    );
  const scope = row.categoryId
    ? "分类：" + getCategoryPath(row.categoryId)
    : row.systemId
      ? "系统：" + (getSystem(row.systemId)?.name || "未知")
      : "全局属性";
  return (types[row.dataType] || row.dataType) + " · " + scope;
}
</script>
<template>
  <PageHeader :title="name"
    ><CreateButton
      :id="tags ? 'addTagBtn' : 'addAttributeBtn'"
      :label="'新建' + name"
      @click="edit()"
  /></PageHeader>
  <section class="definitions-section">
    <div class="panel-header">
      <div class="panel-title">
        {{ tags ? "全部标签" : "属性定义" }}（{{ rows.length }}）
      </div>
    </div>
    <div class="panel-body management-list">
      <div v-for="row in rows" :key="row.id" class="management-row">
        <div
          class="item-avatar"
          :style="{
            color: 'color' in row ? String(row.color) : '#465fea',
            backgroundColor: 'color' in row ? row.color + '20' : '#eef1ff',
          }"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <use
              :href="
                tags
                  ? './assets/images/tag.svg#art'
                  : './assets/images/attribute.svg#art'
              "
            />
          </svg>
        </div>
        <div class="management-main">
          <div class="management-title">
            {{ row.name }}
            <span
              v-if="'required' in row && row.required"
              class="status status-1"
              >必填</span
            >
          </div>
          <div class="management-description">{{ description(row) }}</div>
        </div>
        <div class="row-actions">
          <MoreMenu
            :label="row.name + '更多操作'"
            :actions="[
              { label: '编辑', run: () => edit(row.id) },
              { label: '删除', danger: true, run: () => remove(row.id) },
            ]"
          />
        </div>
      </div>
      <Empty v-if="!rows.length">
        暂无{{ name
        }}<Button variant="ghost" class="btn" @click="edit()"
          >新建{{ name }}</Button
        >
      </Empty>
    </div>
  </section>
</template>
