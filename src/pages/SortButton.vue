<script setup lang="ts">
import IconButton from "../components/ui/IconButton.vue";
import { ArrowUpDown, ChevronDown } from "@lucide/vue";

import Tooltip from "../components/ui/Tooltip.vue";

import { Button } from "../components/ui/button";

import Sheet from "../components/ui/Sheet.vue";

import { computed, ref } from "vue";
import { useLayout } from "../breakpoints";
import { popup } from "../app/components/menu.ts";
import { queueViewSave } from "../app/router.ts";
import { SORT_OPTIONS } from "../app/services/search.ts";
import { state } from "../app/state.ts";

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
  state.sort = directions.some(([id]) => id === value)
    ? field + "-" + value
    : value + "-" + direction;
  queueViewSave();
}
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
  <Tooltip v-else :disabled="!compact" :label="caption || '排序'"
    ><Button
      variant="ghost"
      type="button"
      :id="recordLabel ? 'recordSort' : undefined"
      class="item-sort"
      :class="compact ? 'field' : 'btn'"
      :aria-haspopup="mobile ? 'dialog' : 'menu'"
      :aria-expanded="sheet"
      :aria-label="'物品排序，' + caption"
      @click="choose"
    >
      <span class="sort-label">{{ compact ? "排序" : caption }}</span><span
        v-if="!compact"
        class="sort-short"
        >排序</span
      >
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
      <Button
        variant="ghost"
        class="btn primary"
        data-close
        @click="sheet = false"
      >
        完成
      </Button>
    </div>
  </Sheet>
</template>
