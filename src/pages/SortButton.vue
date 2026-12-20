<script setup>
import { popup } from "../../js/components/menu.js";
import { queueViewSave } from "../../js/router.js";
import { SORT_OPTIONS } from "../../js/services/search.js";
import { state } from "../../js/state.js";

defineProps({ compact: Boolean });
function choose(event) {
  const select = event.currentTarget;
  const [field, direction] = state.sort.split("-");
  popup(
    select,
    [
      {
        title: "排序依据",
        current: field,
        entries: [
          ["updatedAt", "更新时间"],
          ["createdAt", "创建时间"],
          ["name", "物品名称"],
          ["quantity", "物品数量"],
        ],
      },
      {
        title: "排序方式",
        current: direction,
        entries: [
          ["asc", "升序"],
          ["desc", "降序"],
        ],
      },
    ],
    (value) => {
      state.sort = ["asc", "desc"].includes(value)
        ? field + "-" + value
        : value + "-" + direction;

      document.querySelector(".item-sort")?.focus({ preventScroll: true });
      queueViewSave();
    },
  );
}
</script>
<template>
  <button
    type="button"
    class="item-sort"
    :class="compact ? 'field' : 'btn'"
    aria-haspopup="menu"
    aria-expanded="false"
    :title="SORT_OPTIONS.get(state.sort)"
    :aria-label="'物品排序，' + SORT_OPTIONS.get(state.sort)"
    @click="choose"
  >
    <span class="sort-label">{{
      compact ? "排序" : SORT_OPTIONS.get(state.sort)
    }}</span><span v-if="!compact" class="sort-short">排序</span> ▾
  </button>
</template>
