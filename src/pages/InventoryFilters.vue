<script setup lang="ts">
import TagChoices from "../dialogs/TagChoices.vue";
import { state } from "../app/state.ts";
import { db } from "../app/core/database.ts";
import { STATUS } from "../app/config.ts";
import { statusChoices } from "../app/components/menu.ts";
const emit = defineEmits(["close", "reset"]);
</script>
<template>
  <form @submit.prevent="emit('close')">
    <header>
      <strong id="filterTitle">筛选</strong
      ><button class="btn" aria-label="关闭">×</button>
    </header>
    <fieldset>
      <legend>物品状态</legend>
      <div class="filter-options">
        <label class="tag-filter-option"
          ><input
            type="checkbox"
            name="filterStatus"
            value=""
            :checked="!state.statuses.length"
            @change="
              state.statuses = [];
              ($event.target as HTMLInputElement).checked = true;
            "
          /><span class="status status-0">全部</span></label
        >
        <label
          class="tag-filter-option"
          v-for="[id, label] in statusChoices"
          :key="id"
          ><input
            type="checkbox"
            name="filterStatus"
            :value="id"
            v-model="state.statuses"
          /><span class="status" :class="STATUS[id].className">{{
            label
          }}</span></label
        >
      </div>
    </fieldset>
    <fieldset>
      <legend>标签</legend>
      <TagChoices
        :tags="db.tagDefinitions"
        name="filterTag"
        v-model="state.tagIds"
      />
    </fieldset>
    <fieldset>
      <legend>标签匹配</legend>
      <div class="filter-options">
        <label
          class="tag-filter-option"
          v-for="(label, mode) in { OR: '包含任一', AND: '同时包含' }"
          :key="mode"
          ><input
            type="radio"
            name="tagMatch"
            :value="mode"
            v-model="state.tagMatch"
          />{{ label }}</label
        >
      </div>
    </fieldset>
    <footer>
      <button
        type="button"
        class="btn"
        id="resetFilterDraft"
        @click="emit('reset')"
      >
        重置</button
      ><button class="btn primary">关闭</button>
    </footer>
  </form>
</template>
