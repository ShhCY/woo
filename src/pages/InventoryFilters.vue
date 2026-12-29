<script setup lang="ts">
import MatchMode from "./MatchMode.vue";
import IconButton from "../components/ui/IconButton.vue";
import { RadioGroupRoot, RadioGroupItem } from "reka-ui";
import { X } from "@lucide/vue";

import Checkbox from "../components/ui/Checkbox.vue";

import { Button } from "../components/ui/button";

import TagChoices from "../dialogs/TagChoices.vue";
import { state } from "../app/state.ts";
import { db } from "../app/core/database.ts";
import StatusBadge from "../components/ui/StatusBadge.vue";
import { statusChoices } from "../app/components/menu.ts";
const emit = defineEmits(["close", "reset"]);
</script>
<template>
  <form @submit.prevent="emit('close')">
    <header>
      <strong id="filterTitle">筛选</strong
      ><IconButton hide-tooltip label="关闭" @click="emit('close')"
        ><X :size="20"
      /></IconButton>
    </header>
    <fieldset>
      <legend>物品状态</legend>
      <MatchMode label="状态匹配" v-model="state.excludeStatus" />
      <div class="filter-options">
        <label class="tag-filter-option"
          ><Checkbox
            name="filterStatus"
            value=""
            :model-value="!state.statuses.length"
            @update:model-value="state.statuses = []" /><StatusBadge
            code="0"
            label="全部"
        /></label>
        <label
          class="tag-filter-option"
          v-for="[id, label] in statusChoices"
          :key="id"
          ><Checkbox
            name="filterStatus"
            :value="id"
            :model-value="state.statuses.includes(id)"
            @update:model-value="
              (v) =>
                (state.statuses = v
                  ? [...state.statuses, id]
                  : state.statuses.filter((x) => x !== id))
            " /><StatusBadge :code="id" :label="label"
        /></label>
      </div>
    </fieldset>
    <fieldset>
      <legend>标签</legend>
      <MatchMode label="标签条件" v-model="state.excludeTags" />
      <TagChoices
        :tags="db.tagDefinitions"
        name="filterTag"
        v-model="state.tagIds"
      />
    </fieldset>
    <fieldset>
      <legend>标签匹配</legend>
      <RadioGroupRoot
        v-model="state.tagMatch"
        aria-label="标签匹配"
        class="filter-options"
        ><RadioGroupItem
          v-for="(label, mode) in { OR: '匹配任一', AND: '匹配全部' }"
          :key="mode"
          :value="mode"
          class="tag-filter-option"
          >{{ label }}</RadioGroupItem
        ></RadioGroupRoot
      >
    </fieldset>
    <footer>
      <Button
        variant="ghost"
        type="button"
        class="btn"
        id="resetFilterDraft"
        @click="emit('reset')"
      >
        重置</Button
      ><Button type="submit" variant="ghost" class="btn primary">关闭</Button>
    </footer>
  </form>
</template>
