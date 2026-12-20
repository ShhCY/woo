<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { menu, dismissPopup } from "../app/components/menu.ts";
import CategoryTree from "./CategoryTree.vue";
import { STATUS } from "../app/config.ts";
const { anchor, groups, choose, tree } = menu.value!;
const root = ref<HTMLElement>();
function position() {
  const el = root.value!,
    r = anchor.getBoundingClientRect();
  const above = r.top - 14,
    below = innerHeight - r.bottom - 14,
    up = below < el.scrollHeight && above > below;
  el.style.maxHeight = Math.max(0, up ? above : below) + "px";
  el.style.left =
    Math.max(8, Math.min(r.left, innerWidth - el.offsetWidth - 8)) + "px";
  el.style.top = (up ? r.top - el.offsetHeight - 6 : r.bottom + 6) + "px";
}
function outside(e: Event) {
  if (
    e.target instanceof Node &&
    !root.value?.contains(e.target) &&
    !anchor.contains(e.target)
  )
    dismissPopup();
}
function pick(value: string) {
  dismissPopup(true);
  choose(value);
}
function key(e: KeyboardEvent) {
  const all = [...root.value!.querySelectorAll("button")],
    i = all.findIndex((b) => b === document.activeElement);
  if (["Escape", "Tab"].includes(e.key)) {
    e.stopPropagation();
    dismissPopup(true);
    return;
  }
  const n: Record<string, number> = {
    ArrowDown: i + 1,
    ArrowUp: i - 1,
    Home: 0,
    End: all.length - 1,
  };
  if (all.length && e.key in n) {
    e.preventDefault();
    all[(n[e.key] + all.length) % all.length].focus();
  }
}
onMounted(() => {
  position();
  root
    .value!.querySelector<HTMLButtonElement>(
      "button[aria-checked=true],button[aria-pressed=true]",
    )
    ?.focus({ preventScroll: true });
  if (!root.value!.contains(document.activeElement))
    root.value!.querySelector("button")?.focus({ preventScroll: true });
  document.addEventListener("pointerdown", outside, true);
  window.addEventListener("resize", position);
  document.addEventListener("scroll", outside, true);
});
onUnmounted(() => {
  document.removeEventListener("pointerdown", outside, true);
  window.removeEventListener("resize", position);
  document.removeEventListener("scroll", outside, true);
});
</script>
<template>
  <div
    ref="root"
    :role="tree ? 'dialog' : 'menu'"
    :class="{ 'tree-popup': !!tree }"
    :aria-label="
      anchor.getAttribute('aria-label') || anchor.textContent || '操作'
    "
    class="system-actions-popover choice-popup"
    style="z-index: 3000; position: fixed"
    @keydown="key"
  >
    <CategoryTree v-if="tree" v-bind="tree" @choose="pick" />
    <div role="group" v-for="(g, i) in groups" :key="i" :aria-label="g.title">
      <div v-if="g.title" class="tag-filter-heading">{{ g.title }}</div>
      <button
        v-for="[value, label] in g.entries"
        :key="value"
        class="system-menu-action"
        :class="{ danger: value === 'delete' }"
        :role="g.current == null ? 'menuitem' : 'menuitemradio'"
        :aria-checked="
          g.current == null ? undefined : String(g.current) === value
        "
        :data-choice="value"
        @click="pick(value)"
      >
        <span :class="g.status ? ['status', STATUS[value].className] : ''">{{
          label
        }}</span>
      </button>
    </div>
  </div>
</template>
