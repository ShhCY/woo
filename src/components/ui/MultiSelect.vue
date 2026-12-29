<script setup lang="ts">
import {
  ComboboxRoot,
  ComboboxAnchor,
  ComboboxInput,
  ComboboxPortal,
  ComboboxContent,
  ComboboxViewport,
  ComboboxItem,
  ComboboxEmpty,
  ComboboxTrigger,
} from "reka-ui";
import { ChevronDown, X } from "@lucide/vue";
defineProps<{
  options: string[];
  label: string;
  id?: string;
  required?: boolean;
}>();
const model = defineModel<string[]>({ default: () => [] });
</script>
<template>
  <ComboboxRoot multiple v-model="model" open-on-focus open-on-click>
    <ComboboxAnchor class="form-control multi-anchor"
      ><ComboboxInput
        :id="id"
        :aria-label="label"
        :aria-required="required || undefined"
        placeholder="搜索或选择" /><ComboboxTrigger
        type="button"
        :aria-label="'选择' + label"
        ><ChevronDown :size="16" /></ComboboxTrigger
    ></ComboboxAnchor>
    <ComboboxPortal
      ><ComboboxContent
        position="popper"
        class="woo-more woo-options multi-options"
        :side-offset="4"
        ><ComboboxViewport
          ><ComboboxEmpty>没有匹配项</ComboboxEmpty
          ><ComboboxItem v-for="opt in options" :key="opt" :value="opt">{{
            opt
          }}</ComboboxItem></ComboboxViewport
        ></ComboboxContent
      ></ComboboxPortal
    >
    <div class="filter-options" v-if="model.length">
      <button
        type="button"
        class="btn small"
        v-for="v in model"
        :key="v"
        :aria-label="'移除' + v"
        @click="model = model.filter((x) => x !== v)"
      >
        {{ v }} <X :size="16" aria-hidden="true" />
      </button>
    </div>
  </ComboboxRoot>
</template>
<style>
.multi-anchor {
  display: flex;
  align-items: center;
}
.multi-anchor input {
  min-width: 0;
  flex: 1;
  background: transparent;
  border: 0;
}
.multi-anchor button {
  border: 0;
  background: none;
}
.multi-options {
  min-width: var(--reka-combobox-trigger-width);
  max-height: 220px;
}
.multi-options [role="option"] {
  padding: 8px;
  cursor: pointer;
}
.multi-options [aria-selected="true"] {
  color: var(--primary-text);
  background: var(--selected);
}
</style>
