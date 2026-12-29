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
          class="icon-btn item-more"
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
          class="icon-btn item-more"
          label="更多物品操作"
          aria-haspopup="menu"
          @click.stop="openMore($event.currentTarget, item.id)"
        >
          <Ellipsis :size="20" />
        </IconButton></td
    ></template>
  </component>
</template>
