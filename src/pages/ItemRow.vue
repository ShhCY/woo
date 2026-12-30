<script setup lang="ts">
import IconButton from "../components/ui/IconButton.vue";

import Checkbox from "../components/ui/Checkbox.vue";

import ItemAvatar from "../components/shared/ItemAvatar.vue";

import { Ellipsis } from "@lucide/vue";
import { computed } from "vue";
import { state } from "../app/state.ts";
import {
  expandParents,
  getCategory,
  getItemTags,
  getCategoryPath,
} from "../app/core/query.ts";
import { shortDate, formatDetailDate } from "../app/utils/date.ts";
import { openMore } from "../app/components/itemActions.ts";
import { openItemDetail } from "../app/components/modal.ts";
import QuickField from "../components/shared/QuickField.vue";
import Tag from "../components/shared/Tag.vue";
const props = defineProps<{ item: Item; card?: boolean }>();
const path = computed(() => getCategoryPath(props.item.categoryId) || "未分类");
const tags = computed(() => getItemTags(props.item.id));
const limit = computed(() => (props.card ? 2 : 3));
function filterPath() {
  if (state.selection) return pick();
  state.categoryId = props.item.categoryId;
  state.categoryScope = state.categoryId ? "all" : "uncategorized";
  if (getCategory(state.categoryId)?.parentId) state.categoryTreeMode = true;
  expandParents(state.categoryId, state.expandedCategories);
}
function pick() {
  const id = props.item.id;
  state.selection ??= new Set();
  if (state.selection.has(id)) state.selection.delete(id);
  else state.selection.add(id);
}
function activate() {
  if (state.selection) pick();
  else openItemDetail(props.item.id);
}
</script>
<template>
  <component
    :is="card ? 'div' : 'tr'"
    :class="card ? 'item-card' : 'item-row'"
    :data-select-item="item.id"
    tabindex="0"
    @keydown.enter.self.prevent="activate"
    @keydown.space.self.prevent="activate"
    @click="activate"
  >
    <component :is="card ? 'div' : 'td'" :class="{ 'item-card-top': card }">
      <div
        class="item-name-cell"
        :style="card ? { display: 'contents' } : null"
      >
        <Checkbox
          v-if="!card"
          :aria-label="'选择' + item.name"
          :data-pick="state.selection ? '' : undefined"
          :data-start="state.selection ? undefined : ''"
          :model-value="!!state.selection?.has(item.id)"
          @click.stop
          @update:model-value="pick()"
        />
        <ItemAvatar :item="item" />
        <div v-if="!card">
          <div class="item-name" :data-overflow="item.name">
            {{ item.name }}
          </div>
        </div>
      </div>
      <template v-if="card"
        ><QuickField :item="item" :readonly="!!state.selection"
      /></template>
    </component>
    <template v-if="card">
      <div class="item-card-bottom">
        <div class="item-card-name" :data-overflow="item.name">
          {{ item.name }}
        </div>
        <QuickField :item="item" quantity :readonly="!!state.selection" />
      </div>
      <button
        type="button"
        @click.stop="filterPath"
        class="category-path item-card-meta"
        :data-overflow="path"
      >
        <bdi>{{ path }}</bdi>
      </button>
    </template>
    <template v-else>
      <td><QuickField :item="item" :readonly="!!state.selection" /></td>
      <td class="muted">
        <button
          type="button"
          @click.stop="filterPath"
          class="category-path path-tail"
          :data-overflow="path"
        >
          <bdi>{{ path }}</bdi>
        </button>
      </td>
      <td>
        <QuickField :item="item" quantity :readonly="!!state.selection" />
      </td>
    </template>
    <component :is="card ? 'div' : 'td'" :class="{ 'card-footer': card }">
      <label v-if="card" class="card-select" @click.stop
        ><Checkbox
          :aria-label="'选择' + item.name"
          :data-pick="state.selection ? '' : undefined"
          :data-start="state.selection ? undefined : ''"
          :model-value="!!state.selection?.has(item.id)"
          @click.stop
          @update:model-value="pick()"
        />
      </label>
      <span :class="{ 'card-tags': card }"
        ><Tag
          v-for="tag in tags.slice(0, limit)"
          :key="tag.id"
          :tag="tag"
        /><span v-if="tags.length > limit"
          >+{{ tags.length - limit }}</span
        ></span
      >
      <template v-if="card"
        ><IconButton
          v-if="!state.selection"
          class="item-more"
          label="更多物品操作"
          aria-haspopup="menu"
          @click.stop="openMore($event.currentTarget, item.id)"
        >
          <Ellipsis :size="20" /></IconButton
      ></template>
    </component>
    <template v-if="!card"
      ><td class="muted" :data-date-tip="formatDetailDate(item.updatedAt)">
        {{ shortDate(item.updatedAt) }}
      </td>
      <td>
        <IconButton
          v-if="!state.selection"
          class="item-more"
          label="更多物品操作"
          aria-haspopup="menu"
          @click.stop="openMore($event.currentTarget, item.id)"
        >
          <Ellipsis :size="20" />
        </IconButton></td
    ></template>
  </component>
</template>

<style>
.item-table {
  min-width: 760px;
  width: 100%;
  border-collapse: collapse;
}
.item-table th {
  text-align: left;
  color: var(--muted);
  font-weight: 400;
  font-size: var(--font-sm);
  padding: var(--space-md) var(--space-lg);
  background: var(--surface);
}
.item-table tr.item-row {
  cursor: pointer;
}
.item-name-cell {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 180px;
}
.item-name {
  font-weight: 400;
}
.item-card .item-avatar {
  width: 42px;
  height: 42px;
}
.item-card-top,
.item-card-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.item-card .quick-status {
  margin-left: auto;
  padding: 0;
}
.item-card-meta {
  color: var(--muted);
  font-size: var(--font-sm);
  margin: 0;
  min-width: 0;
}
.item-card-bottom .quick {
  padding: 0;
  flex: none;
}
.item-row:focus-visible,
.item-card:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: -2px;
}
.item-name-cell > div:last-child {
  min-width: 0;
}
.item-table th,
.item-table td:last-child {
  white-space: nowrap;
}
@media (max-width: 767px) {
  .item-card .item-avatar {
    width: 34px;
    height: 34px;
  }
  .item-card-top .status {
    padding: 3px 5px;
  }
  .item-table :is(th, td) {
    padding: var(--space-md);
  }
}

.item-table td {
  padding: 14px var(--space-lg);
  border-top: 1px solid var(--line);
  vertical-align: middle;
  white-space: nowrap;
}
.item-table .item-name {
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.item-cards {
  display: grid;
  grid-template-columns: repeat(
    auto-fill,
    minmax(max(min(100%, 210px), calc((100% - 36px) / 4)), 1fr)
  );
  gap: 12px;
  padding: 0;
}
.item-card {
  cursor: pointer;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: 1px;
  grid-template-rows: auto auto auto 1fr;
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow: hidden;
  background-clip: padding-box;
  padding: 12px 12px 4px;
}

.item-card:has(:checked, [aria-checked="true"]) {
  background-color: var(--selected);
  border-color: var(--primary);
}
.item-card-name {
  font-weight: 600;
  color: var(--text);
}
.item-card-top {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  min-width: 0;
  gap: 4px;
}
.item-card-top .item-avatar {
  flex: none;
  width: 32px;
  height: 32px;
}
.card-footer {
  align-self: end;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-height: 36px;
  margin-inline: -6px;
}
.card-select {
  flex: none;
  display: grid;
  place-items: center;
  height: 34px;
  width: 30px;
  cursor: pointer;
}
.card-select [role="checkbox"] {
  width: 16px;
  height: 16px;
  accent-color: var(--primary);
  margin: 0;
  cursor: pointer;
}
@media (max-width: 767px) {
  .item-table {
    width: max-content;
    min-width: 100%;
  }
  .item-table td {
    width: auto;
  }
  .item-card {
    gap: var(--space-md);
    min-width: 0;
    padding: 10px 10px 2px;
  }
}
@media (pointer: coarse) {
  :is(.card-select, .item-more) {
    width: 44px;
    height: 44px;
  }
}
.card-tags {
  display: flex;
  gap: 4px;
  align-items: center;
  overflow: hidden;
  min-width: 0;
  flex: 1;
  container: tags / inline-size;
}
.card-tags .tag-text {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.card-tags .tag {
  min-width: 0;
}
@container tags (max-width:125px) {
  .card-tags .tag {
    margin: 0;
    padding: 3px;
    background: transparent;
  }
  .card-tags .tag-dot {
    margin: 0;
    width: 8px;
    height: 8px;
  }
  .card-tags .tag-text {
    position: absolute;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
  }
}
.item-table :is(td, th):last-child {
  min-width: 56px;
  padding-inline: 4px;
  position: sticky;
  right: 0;
  background: var(--surface);
  box-shadow: -1px 0 var(--line);
  width: 56px;
  text-align: center;
}
.item-table tr:hover td:last-child {
  background: var(--hover);
}
.item-table tr:has(:checked, [aria-checked="true"]) td:last-child {
  background: var(--selected);
}
.item-table :is(td, th):nth-child(4) {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
@media (min-width: 1024px) and (hover: hover) and (pointer: fine) {
  .item-table
    tr:not(:hover, :focus-within)
    .item-more:not([aria-expanded="true"]) {
    opacity: 0;
  }
}
@media (max-width: 767px) {
  .item-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
}
@media (max-width: 350px) {
  .item-cards {
    grid-template-columns: 1fr;
  }
}
</style>
