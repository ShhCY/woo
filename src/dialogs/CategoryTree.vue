<script setup lang="ts">
import { TreeRoot, TreeItem } from "reka-ui";
import CategoryToggle from "../components/ui/CategoryToggle.vue";
import { computed, ref } from "vue";
import { compareOrder } from "../app/core/model.ts";
import { getCategoryPath } from "../app/core/query.ts";
const {
  categories,
  selected,
  empty,
  mode = "pick",
  topOnly,
  expanded,
} = defineProps<{
  categories: Category[];
  selected?: string | null;
  empty?: string;
  mode?: "pick" | "manage" | "filter";
  topOnly?: boolean;
  expanded?: Set<string>;
}>();
const emit = defineEmits<{
  choose: [id: string];
  expand: [ids: Set<string>];
}>();
const folded = ref(new Set<string>());
const groups = computed(() => {
  const map = new Map<string | null, Category[]>();
  for (const row of [...categories].sort(compareOrder)) {
    const group = map.get(row.parentId) ?? [];
    group.push(row);
    map.set(row.parentId, group);
  }
  return map;
});
const children = (row: Category) =>
  topOnly ? undefined : groups.value.get(row.id);
const keys = computed(() =>
  expanded
    ? [...expanded]
    : categories.filter((c) => !folded.value.has(c.id)).map((c) => c.id),
);
function update(ids: string[]) {
  if (expanded) emit("expand", new Set(ids));
  else {
    const next = new Set(ids);
    folded.value = new Set(
      categories.filter((c) => children(c) && !next.has(c.id)).map((c) => c.id),
    );
  }
}
</script>
<template>
  <div class="category-tree-list" :class="{ 'top-only': topOnly }">
    <button
      v-if="empty"
      type="button"
      class="tree-all"
      :data-pick-category="mode === 'pick' ? '' : undefined"
      :data-category-filter="mode === 'filter' ? '' : undefined"
      :aria-pressed="!selected"
      @click="emit('choose', '')"
    >
      <span class="tree-all-label">{{ empty }}</span><slot name="all-count" />
    </button>
    <slot name="filters" />
    <TreeRoot
      v-if="categories.length"
      aria-label="分类"
      :items="groups.get(null) ?? []"
      :get-key="(c) => c.id"
      :get-children="children"
      :expanded="topOnly ? [] : keys"
      @update:expanded="update"
      :model-value="categories.find((c) => c.id === selected)"
      v-slot="{ flattenItems }"
    >
      <TreeItem
        v-for="entry in flattenItems"
        :key="entry.value.id"
        v-bind="entry.bind"
        v-slot="{ isExpanded, handleToggle }"
        class="woo-node"
        :class="{ 'order-row': mode === 'manage' }"
        :style="{ '--indent': Math.min(8, entry.level - 1) * 14 + 'px' }"
        @select.prevent="mode !== 'manage' && emit('choose', entry.value.id)"
        @toggle="
          (e) => {
            if (mode !== 'manage' && e.detail.originalEvent.type === 'click')
              e.preventDefault();
          }
        "
      >
        <CategoryToggle
          v-if="!topOnly"
          :name="entry.value.name"
          :branch="entry.hasChildren"
          :expanded="isExpanded"
          :data-toggle-category="entry.value.id"
          @click.stop="handleToggle"
        />
        <button
          type="button"
          tabindex="-1"
          class="node-title"
          :data-category-filter="mode === 'filter' ? entry.value.id : undefined"
          :data-pick-category="mode === 'pick' ? entry.value.id : undefined"
          :aria-pressed="
            mode === 'manage' ? undefined : selected === entry.value.id
          "
          @click.stop="
            mode === 'manage' ? handleToggle() : emit('choose', entry.value.id)
          "
        >
          <span
            class="category-tree-label"
            :data-overflow="getCategoryPath(entry.value.id)"
            >{{ entry.value.name }}</span><slot
            name="count"
            :row="entry.value"
          />
        </button>
        <slot name="actions" :row="entry.value" />
      </TreeItem>
    </TreeRoot>
    <div v-else-if="!empty && mode === 'pick'" class="muted">请先新建分类</div>
  </div>
</template>
<style>
.category-tree-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 100%;
  min-width: 0;
}

.category-tree-list > [role="tree"] {
  padding: 0;
  margin: 0;
  list-style: none;
}
.woo-node button.category-tree-toggle {
  position: relative;
}
.woo-node button.category-tree-toggle::after {
  content: "";
  position: absolute;
  inset: 0 -4px;
}
.woo-node,
.tree-all {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 40px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  padding: 0 6px 0 calc(4px + var(--indent, 0px));
  font-size: 14px;
  color: var(--text);
  gap: 4px;
}
.woo-node.order-row {
  padding: 0 4px 0 calc(4px + var(--indent));
  border: 0;
  gap: 4px;
  min-height: 40px;
}
.woo-node .category-tree-toggle {
  width: 20px;
  height: 36px;
}
.node-title {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  min-height: inherit;
  gap: 6px;
  text-align: left;
  background: none;
  border: none;
  color: inherit;
  padding: 0;
  cursor: pointer;
}
.node-title .category-tree-label {
  flex: 1;
  overflow-wrap: anywhere;
}
.node-title small {
  font-size: 12px;
  color: var(--muted);
  white-space: nowrap;
}
.tree-all {
  padding-left: 28px;
  cursor: pointer;
}
.category-tree-list.top-only .tree-all {
  padding-left: 4px;
}
.tree-all-label {
  flex: 1;
  text-align: left;
}
.tree-all small {
  color: var(--muted);
  font-size: 12px;
}
@media (hover: hover) {
  .woo-node:hover,
  .tree-all:hover {
    background: var(--hover);
  }
}
.woo-node[aria-selected="true"],
.tree-all[aria-pressed="true"] {
  color: var(--primary-text);
  background: var(--selected);
}
@media (max-width: 767px), (pointer: coarse) {
  .woo-node,
  .woo-node.order-row,
  .tree-all {
    min-height: 44px;
  }
  .woo-node button.category-tree-toggle::after {
    inset-inline: -12px;
  }
  .woo-node .category-tree-toggle {
    height: 44px;
  }
}
</style>
