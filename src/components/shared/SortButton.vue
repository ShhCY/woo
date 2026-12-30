<script setup lang="ts">
import { commandKey } from "../../composables/useShortcuts";
import IconButton from "../ui/IconButton.vue";
import { ArrowUpDown, ChevronDown } from "@lucide/vue";

import Tooltip from "../ui/Tooltip.vue";

import { Button } from "../ui/button";

import Sheet from "../ui/Sheet.vue";

import { computed, ref } from "vue";
import { useLayout } from "../../breakpoints";
import { popup } from "../../app/components/menu.ts";
import { queueViewSave } from "../../app/router.ts";
import { isItemSort, SORT_OPTIONS } from "../../app/services/search.ts";
import { state } from "../../app/state.ts";

const props = defineProps<{
  iconOnly?: boolean;
  compact?: boolean;
  recordLabel?: string;
}>();
const order = defineModel<number>("order");
const options = computed<[string, string][]>(() => [
  ["0", props.recordLabel + " · 最新优先"],
  ["1", props.recordLabel + " · 最早优先"],
  ["2", "名称"],
]);
const caption = computed(() =>
  props.recordLabel
    ? options.value[order.value ?? 0][1]
    : SORT_OPTIONS.get(state.sort),
);
const { mobile } = useLayout();
const sheet = ref(false);
const fields: [string, string][] = [
  ["updatedAt", "更新时间"],
  ["createdAt", "创建时间"],
  ["name", "物品名称"],
  ["quantity", "物品数量"],
];
const directions: [string, string][] = [
  ["asc", "升序"],
  ["desc", "降序"],
];
function groups() {
  if (props.recordLabel)
    return [
      {
        title: "排序依据",
        current: String(order.value),
        entries: options.value,
      },
    ];
  const [field, direction] = state.sort.split("-");
  return [
    { title: "排序依据", current: field, entries: fields },
    { title: "排序方式", current: direction, entries: directions },
  ];
}
function apply(value: string) {
  if (props.recordLabel) {
    order.value = Number(value);
    return;
  }
  const [field, direction] = state.sort.split("-");
  const next = directions.some(([id]) => id === value)
    ? field + "-" + value
    : value + "-" + direction;
  if (!isItemSort(next)) return;
  state.sort = next;
  queueViewSave();
}
const sortTrigger = ref<InstanceType<typeof Button>>();
commandKey.on((key) => {
  if (key === "s" && state.page === "system") {
    const trigger = sortTrigger.value?.$el as HTMLButtonElement | undefined;
    trigger?.focus();
    trigger?.click();
  }
});
function choose(event: MouseEvent) {
  if (mobile.value) sheet.value = true;
  else popup(event.currentTarget, groups(), apply);
}
</script>
<template>
  <IconButton
    v-if="iconOnly"
    class="item-sort"
    :label="'物品排序，' + caption"
    :aria-haspopup="mobile ? 'dialog' : 'menu'"
    :aria-expanded="sheet"
    @click="choose"
    ><ArrowUpDown :size="20"
  /></IconButton>
  <Tooltip
    v-else
    :disabled="!compact && state.page !== 'system'"
    :shortcut="state.page === 'system' ? 'S' : undefined"
    :label="caption || '排序'"
    ><Button
      variant="ghost"
      type="button"
      ref="sortTrigger"
      :id="recordLabel ? 'recordSort' : undefined"
      class="item-sort"
      :class="compact ? 'field' : 'btn'"
      :aria-haspopup="mobile ? 'dialog' : 'menu'"
      :aria-expanded="sheet"
      :aria-label="'物品排序，' + caption"
      @click="choose"
    >
      <span>{{ compact || mobile ? "排序" : caption }}</span>
      <ChevronDown :size="16" /></Button></Tooltip
  ><Sheet title="物品排序" class="sort-sheet" v-model="sheet">
    <div>
      <section v-for="g in groups()" :key="g.title">
        <h3>{{ g.title }}</h3>
        <button
          type="button"
          v-for="[key, text] in g.entries"
          :key="key"
          :aria-pressed="g.current === key"
          @click="apply(key)"
        >
          {{ text }}
        </button>
      </section>
      <Button variant="primary" data-close @click="sheet = false">
        完成
      </Button>
    </div>
  </Sheet>
</template>

<style>
.item-sort {
  white-space: nowrap;
  cursor: pointer;
  font-size: var(--font-md);
}
.sort-sheet {
  width: 100%;
  max-width: 100%;
  margin: auto 0 0;
  padding: 0;
  border: 0;
  border-radius: 16px 16px 0 0;
}
.sort-sheet > div {
  padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
}
.sort-sheet section {
  margin-bottom: 16px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.sort-sheet h3 {
  font-size: 13px;
  color: var(--muted);
  font-weight: 500;
  margin: 0 0 8px;
  grid-column: 1/-1;
}
.sort-sheet button {
  width: 100%;
  min-height: 44px;
}
.sort-sheet section button {
  border: 0;
  border-radius: 8px;
  background: var(--bg);
  color: var(--text);
}
.sort-sheet button[aria-pressed="true"] {
  background: var(--selected);
  color: var(--primary-text);
}
</style>
