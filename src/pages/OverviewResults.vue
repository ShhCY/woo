<script setup lang="ts">
import IconButton from "../components/ui/IconButton.vue";
import { ArrowLeft } from "@lucide/vue";
import { current } from "../app/core/lifecycle.ts";
import { getSystem, getCategoryPath } from "../app/core/query.ts";
import { matchesItem, sortItems } from "../app/services/search.ts";
import { openItemDetail } from "../app/components/modal.ts";
import QuickField from "../components/shared/QuickField.vue";
import SortButton from "../components/shared/SortButton.vue";
import ItemSummaryRow from "../components/shared/ItemSummaryRow.vue";
import Empty from "../components/ui/Empty.vue";
import { computed } from "vue";
import { Button } from "../components/ui/button";
import { state } from "../app/state";
import { db } from "../app/core/database";
import { STATUS } from "../app/config";
import { queueViewSave } from "../app/router";
const { search } = defineProps<{ search: boolean }>();
const emit = defineEmits(["back"]);
const key = computed(() => (search ? "search" : state.overviewList));
const title = computed(
  () =>
    ({
      search: "搜索结果",
      all: "全部物品",
      quantity: "物品数量明细",
      pending: "待办事项",
      recent: "最近更新",
    })[key.value] || STATUS[key.value]?.name,
);
const rows = computed(() =>
  sortItems(
    db.items.filter((item) => {
      if (search)
        return (
          (current(item) ||
            (state.searchArchives && item.archivedAt && !item.deletedAt)) &&
          matchesItem(item, state.keyword)
        );
      if (!current(item)) return false;
      if (key.value === "pending") return [1, 2, 3].includes(item.status);
      return !STATUS[key.value] || String(item.status) === key.value;
    }),
  ),
);
</script>
<template>
  <section
    v-if="!search || state.keyword.trim()"
    :class="search ? 'results' : 'panel'"
    :data-overview="key"
  >
    <div class="panel-header result-header">
      <IconButton
        v-if="!search"
        id="backToOverview"
        label="返回总览"
        @click="emit('back')"
        ><ArrowLeft :size="20"
      /></IconButton>
      <div class="panel-title">
        {{ title }} <span class="muted">（{{ rows.length }}）</span>
      </div>
      <SortButton compact :icon-only="!search" />
    </div>
    <div class="panel-body recent-list">
      <ItemSummaryRow
        v-for="item in rows"
        :key="item.id"
        :item="item"
        @inspect="openItemDetail(item.id)"
      >
        <template #meta
          >{{ getSystem(item.systemId)?.name }} ·
          {{ getCategoryPath(item.categoryId) || "未分类" }}</template
        >
        <template v-if="item.archivedAt">已归档</template
        ><template v-else
          ><QuickField :item="item" /><QuickField :item="item" quantity
        /></template> </ItemSummaryRow
      ><Empty v-if="!rows.length">
        未找到物品<Button
          variant="neutral"
          v-if="search"
          @click="
            state.keyword = '';
            queueViewSave();
          "
        >
          清除搜索
        </Button>
      </Empty>
    </div>
  </section>
</template>

<style>
.recent-list {
  --row-inset: 20px;
  padding-inline: 0;
  display: flex;
  flex-direction: column;
}
.result-header {
  flex-wrap: wrap;
  gap: 10px;
}
.result-header .item-sort {
  margin-left: auto;
}
@media (max-width: 767px) {
  .recent-list {
    --row-inset: 14px;
    padding: 10px 0;
  }
  .result-header .item-sort {
    order: 3;
    width: 100%;
  }
}
.results .result-header {
  display: flex;
  padding-inline: 0;
  border: 0;
  justify-content: space-between;
}
.results .item-sort {
  width: auto;
  margin-left: auto;
}
.panel .result-header {
  justify-content: flex-start;
  flex-wrap: nowrap;
  gap: 6px;
  padding: 8px 12px;
}
.panel .result-header .panel-title {
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
