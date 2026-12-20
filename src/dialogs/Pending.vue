<script setup lang="ts">
import { computed } from "vue";
import Frame from "./Frame.vue";
import { db } from "../app/core/database.ts";
import { getSystem } from "../app/core/query.ts";
import { current } from "../app/core/lifecycle.ts";
import { STATUS } from "../app/config.ts";
import { openItemDetail, closeModal } from "../app/components/modal.ts";
const { code } = defineProps<{ code: string }>();
defineEmits(["view"]);
const items = computed(() =>
  db.items
    .filter((i) => current(i) && String(i.status) === code)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
);
</script>
<template>
  <Frame :title="STATUS[code].name + ' · ' + items.length + ' 条'"
    ><div class="pending-list">
      <button
        v-for="item in items.slice(0, 10)"
        :key="item.id"
        type="button"
        class="pending-row"
        @click="openItemDetail(item.id)"
      >
        <span class="item-avatar emoji-avatar">{{
          item.avatar || "📦"
        }}</span><span class="manager-name"
          >{{ item.name
          }}<small class="muted">{{
            getSystem(item.systemId)?.name
          }}</small></span
        ><span class="muted">× {{ item.quantity }}</span>
      </button>
      <div v-if="!items.length" class="empty">
        暂无{{ STATUS[code].name }}物品
      </div>
    </div>
    <template #footer
      ><button
        type="button"
        class="btn"
        @click="
          closeModal();
          $emit('view');
        "
      >
        查看全部
      </button></template
    ></Frame
  >
</template>
