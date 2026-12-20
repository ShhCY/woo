<script setup lang="ts">
import Sheet from "../components/ui/Sheet.vue";

import { ref } from "vue";
import { useMediaQuery } from "@vueuse/core";
import { popup } from "../app/components/menu.ts";
import { queueViewSave } from "../app/router.ts";
import { SORT_OPTIONS } from "../app/services/search.ts";
import { state } from "../app/state.ts";

defineProps({ compact: Boolean });
const mobile = useMediaQuery("(max-width:767px)");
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
  const [field, direction] = state.sort.split("-");
  return [
    { title: "排序依据", current: field, entries: fields },
    { title: "排序方式", current: direction, entries: directions },
  ];
}
function apply(value: string) {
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
  <button
    type="button"
    class="item-sort"
    :class="compact ? 'field' : 'btn'"
    :aria-haspopup="mobile ? 'dialog' : 'menu'"
    :aria-expanded="sheet"
    :title="SORT_OPTIONS.get(state.sort)"
    :aria-label="'物品排序，' + SORT_OPTIONS.get(state.sort)"
    @click="choose"
  >
    <span class="sort-label">{{
      compact ? "排序" : SORT_OPTIONS.get(state.sort)
    }}</span><span v-if="!compact" class="sort-short">排序</span> ▾</button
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
      <button class="btn primary" data-close @click="sheet = false">
        完成
      </button>
    </div>
  </Sheet>
</template>
