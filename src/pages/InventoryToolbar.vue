<script setup lang="ts">
import { commandKey } from "../composables/useShortcuts";
import Tooltip from "../components/ui/Tooltip.vue";
import { Button } from "../components/ui/button";
import InventoryFilters from "./InventoryFilters.vue";
import {
  ToggleGroupRoot,
  ToggleGroupItem,
  PopoverRoot,
  PopoverContent,
} from "reka-ui";
import { useLayout } from "../breakpoints";
import { searchFocus } from "../shell";
import Input from "../components/ui/Input.vue";
import SortButton from "../components/shared/SortButton.vue";
import { useBackDismiss } from "../composables/useBackDismiss";
import { computed, ref, useTemplateRef } from "vue";
import Sheet from "../components/ui/Sheet.vue";
import { state } from "../app/state";
const searchInput = useTemplateRef<InstanceType<typeof Input>>("searchInput");
searchFocus.on(() => searchInput.value?.focusAndSelect());
defineProps<{ hasCategories: boolean }>();
const emit = defineEmits(["tree", "reset"]);
const filters = ref(false),
  triggerButton = ref<InstanceType<typeof Button>>();
const trigger = computed(
  () => triggerButton.value?.$el as HTMLButtonElement | undefined,
);
commandKey.on((key) => {
  if (key === "f") {
    trigger.value?.focus();
    filters.value = true;
  }
});
const { mobile } = useLayout();
useBackDismiss(
  () => !mobile.value && filters.value,
  () => {
    filters.value = false;
  },
);
const count = computed(() => state.statuses.length + state.tagIds.length);
function outside(e: CustomEvent) {
  if (trigger.value?.contains(e.target as Node)) e.preventDefault();
}
</script>
<template>
  <div class="inventory-tools">
    <div class="inventory-search">
      <Input
        class="field"
        id="keywordInput"
        ref="searchInput"
        placeholder="搜索物品…"
        aria-label="系统内搜索"
        v-model="state.keyword"
      />
      <Button
        v-if="hasCategories"
        variant="neutral"
        id="openTree"
        class="open-tree"
        @click="emit('tree')"
      >
        分类
      </Button>
      <Tooltip label="筛选" shortcut="F"
        ><Button
          variant="neutral"
          id="openFilters"
          aria-haspopup="dialog"
          ref="triggerButton"
          :aria-expanded="filters"
          @click="filters = !filters"
        >
          筛选{{ count ? " (" + count + ")" : "" }}
        </Button></Tooltip
      >
    </div>
    <div class="inventory-display">
      <SortButton />
      <ToggleGroupRoot
        type="single"
        aria-label="物品视图"
        class="view-toggle"
        :model-value="state.view"
        @update:model-value="
          (v) => {
            if (v === 'card' || v === 'list') state.view = v;
          }
        "
      >
        <ToggleGroupItem
          :value="mode"
          v-for="(label, mode) in { list: '列表', card: '卡片' }"
          :key="mode"
          :class="{ active: state.view === mode }"
          :data-view="mode"
        >
          {{ label }}
        </ToggleGroupItem></ToggleGroupRoot
      >
    </div>
  </div>
  <Sheet
    v-if="mobile"
    title="筛选"
    id="inventoryFilters"
    class="inventory-filters"
    v-model="filters"
    ><InventoryFilters @reset="emit('reset')" @close="filters = false"
  /></Sheet>
  <PopoverRoot v-else v-model:open="filters"
    ><PopoverContent
      id="inventoryFilters"
      class="inventory-filters"
      :reference="trigger"
      align="end"
      :side-offset="6"
      :collision-padding="8"
      aria-labelledby="filterTitle"
      @interact-outside="outside"
      ><InventoryFilters
        @reset="emit('reset')"
        @close="filters = false" /></PopoverContent
  ></PopoverRoot>
</template>

<style>
.inventory-filters .view-toggle {
  width: fit-content;
}
.inventory-tools,
.inventory-results {
  padding: 8px var(--space-lg);
}
.inventory-search {
  min-width: 0;
  flex: 1;
  max-width: 34rem;
}
.inventory-search input {
  min-width: 0;
  flex: 1;
}
.inventory-search button {
  white-space: nowrap;
}
.inventory-display .item-sort {
  width: auto;
}
.inventory-filters {
  background: var(--surface);
  overflow: auto;
  z-index: 4010;
  inset: auto;
  margin: 0;
  padding: 0;
  width: min(360px, 96vw);
  max-height: min(
    calc(100dvh - 16px),
    var(--reka-popper-available-height, 100dvh)
  );
  border: 1px solid var(--line);
  border-radius: var(--radius);
  color: var(--text);
  box-shadow: 0 8px 24px var(--shadow-color);
}
.inventory-filters form {
  display: grid;
  gap: 16px;
  padding: 16px;
}
.inventory-filters fieldset {
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}
.inventory-filters legend {
  font-size: 13px;
  margin-bottom: 6px;
}
.filter-options {
  flex-wrap: wrap;
}
@media (max-width: 767px) {
  .inventory-search {
    max-width: none;
  }
  .inventory-filters {
    inset: auto 0 0;
    width: 100%;
    max-width: none;
    max-height: 85dvh;
    border-radius: 16px 16px 0 0;
    padding-bottom: env(safe-area-inset-bottom);
  }
}
.inventory-tools {
  position: sticky;
  top: var(--bar-height);
  z-index: 8;
  background: var(--bg);
  padding: 8px 0 10px;
  border-bottom: 1px solid var(--line);
}
.open-tree {
  display: none;
}
@media (max-width: 1023px) {
  .open-tree {
    display: inline-flex;
  }
}
@container (max-width:880px) {
  .open-tree {
    display: inline-flex;
  }
}
@media (max-width: 767px) {
  .inventory-tools {
    top: var(--bar-height);
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(88px, 1.55fr);
    gap: 6px;
  }
  .inventory-tools:not(:has(.open-tree)) {
    grid-template-columns: 1fr 1fr 1.55fr;
  }
  .inventory-search,
  .inventory-display {
    display: contents;
  }
  .inventory-search input {
    grid-column: 1/-1;
  }
}
.inventory-tools :is(button, input, .view-toggle) {
  height: var(--control-height);
  min-height: var(--control-height);
}
.inventory-tools .view-toggle {
  display: flex;
  align-items: center;
  min-width: 0;
}
.inventory-tools .view-toggle button {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  padding-inline: 6px;
}
.inventory-tools .item-sort {
  gap: 3px;
  white-space: nowrap;
}
.inventory-section:has(.batch-bar) .inventory-tools {
  display: none;
}
@media (max-width: 767px) {
  .inventory-tools .btn {
    padding: 5px 7px;
    min-width: 0;
    padding-inline: 3px;
    font-size: 13px;
  }
  .inventory-tools .view-toggle button {
    padding-inline: 2px;
    font-size: 13px;
  }
}
</style>
