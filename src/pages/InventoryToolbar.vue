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
import { useTemplateRef } from "vue";
const searchInput = useTemplateRef<InstanceType<typeof Input>>("searchInput");
searchFocus.on(() => searchInput.value?.focusAndSelect());
import Input from "../components/ui/Input.vue";
import SortButton from "../components/shared/SortButton.vue";
import { useBackDismiss } from "../app/components/overlays";
import { computed, ref } from "vue";
import Sheet from "../components/ui/Sheet.vue";
import { state } from "../app/state";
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
        variant="ghost"
        class="btn"
        id="openTree"
        @click="emit('tree')"
      >
        分类
      </Button>
      <Tooltip label="筛选" shortcut="F"
        ><Button
          variant="ghost"
          class="btn"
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
  <Sheet v-if="mobile" title="筛选" id="inventoryFilters" v-model="filters"
    ><InventoryFilters @reset="emit('reset')" @close="filters = false"
  /></Sheet>
  <PopoverRoot v-else v-model:open="filters"
    ><PopoverContent
      id="inventoryFilters"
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
