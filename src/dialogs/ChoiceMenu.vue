<script setup lang="ts">
import {
  DropdownMenuRoot,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  PopoverRoot,
  PopoverContent,
} from "reka-ui";
import { menu, dismissPopup } from "../app/components/menu.ts";
import CategoryTree from "./CategoryTree.vue";
import StatusBadge from "../components/ui/StatusBadge.vue";
const entry = menu.value!,
  { anchor, groups, tree } = entry;
const title = anchor.getAttribute("aria-label") || anchor.textContent || "操作";
function change(open: boolean) {
  if (!open && menu.value === entry) dismissPopup();
}
function pick(value: string) {
  dismissPopup(true);
  entry.choose(value);
}
</script>
<template>
  <PopoverRoot v-if="tree" :open="true" @update:open="change"
    ><PopoverContent
      :reference="anchor"
      :aria-label="title"
      align="start"
      :side-offset="6"
      :collision-padding="8"
      class="woo-more choice-popup tree-popup"
      @escape-key-down.stop="dismissPopup(true)"
      @close-auto-focus.prevent
      ><CategoryTree v-bind="tree" @choose="pick" /></PopoverContent
  ></PopoverRoot>
  <DropdownMenuRoot v-else :open="true" :modal="false" @update:open="change"
    ><DropdownMenuContent
      :reference="anchor"
      :aria-label="title"
      align="start"
      :side-offset="6"
      :collision-padding="8"
      class="woo-more choice-popup"
      @escape-key-down.stop="dismissPopup(true)"
      @close-auto-focus.prevent
    >
      <div role="group" v-for="(g, i) in groups" :key="i" :aria-label="g.title">
        <div v-if="g.title" class="tag-filter-heading">{{ g.title }}</div>
        <DropdownMenuRadioGroup
          v-if="g.current != null"
          :model-value="String(g.current)"
          :aria-label="g.title || title"
        >
          <DropdownMenuRadioItem
            as="button"
            type="button"
            v-for="[value, label] in g.entries"
            :key="value"
            :value="value"
            class="system-menu-action"
            :data-choice="value"
            @select="pick(value)"
          >
            <StatusBadge v-if="g.status" :code="value" :label="label" /><span
              v-else
              >{{ label }}</span
            >
          </DropdownMenuRadioItem></DropdownMenuRadioGroup
        >
        <template v-else
          ><DropdownMenuItem
            as="button"
            type="button"
            v-for="[value, label] in g.entries"
            :key="value"
            class="system-menu-action"
            :class="{ danger: value === 'delete' }"
            :data-choice="value"
            @select="pick(value)"
            >{{ label }}</DropdownMenuItem
          ></template
        >
      </div></DropdownMenuContent
    ></DropdownMenuRoot
  >
</template>
