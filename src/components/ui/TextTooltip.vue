<script setup lang="ts">
// One delayed tooltip for the entire list, including virtual anchors inside dialogs.
import { shallowRef } from "vue";
import { useEventListener, useTimeoutFn } from "@vueuse/core";
import {
  TooltipRoot,
  TooltipTrigger,
  TooltipPortal,
  TooltipContent,
} from "reka-ui";
import { useTooltipIntent } from "../../composables/useTooltipIntent";
const { active, canOpen } = useTooltipIntent();
const id = Symbol();
const target = shallowRef<HTMLElement>();
let pending: HTMLElement | undefined;
function dismiss() {
  stop();
  pending = undefined;
  target.value = undefined;
  if (active.value === id) active.value = undefined;
}
function show() {
  if (!pending?.isConnected || !canOpen()) return;
  if (
    pending.hasAttribute("data-overflow") &&
    pending.scrollWidth <= pending.clientWidth &&
    pending.scrollHeight <= pending.clientHeight
  )
    return;
  target.value = pending;
  active.value = id;
}
const { start, stop } = useTimeoutFn(show, 500, { immediate: false });
const selector = "[data-overflow],[data-date-tip]";
useEventListener(
  document,
  "pointermove",
  (e) => {
    const node =
      e.target instanceof Element
        ? e.target.closest<HTMLElement>(selector)
        : null;
    if (node && node === pending) return;
    dismiss();
    if (!node || e.pointerType !== "mouse" || e.buttons) return;
    pending = node;
    start();
  },
  true,
);
useEventListener(
  document,
  "focusin",
  (e) => {
    dismiss();
    if (!(e.target instanceof HTMLElement) || !canOpen()) return;
    pending = e.target.matches(selector)
      ? e.target
      : (e.target.querySelector<HTMLElement>(selector) ?? undefined);
    show();
  },
  true,
);
useEventListener(
  document,
  "pointerout",
  (e) => {
    if (pending && !pending.contains(e.relatedTarget as Node | null)) dismiss();
  },
  true,
);
useEventListener(
  document,
  ["scroll", "focusout", "pointerdown"],
  dismiss,
  true,
);
useEventListener(window, ["resize", "blur"], dismiss);
useEventListener(
  document,
  "keydown",
  (e) => {
    if (e.key === "Escape") dismiss();
  },
  true,
);
</script>
<template>
  <TooltipRoot
    v-if="target && active === id"
    :open="true"
    @update:open="!$event && dismiss()"
  >
    <TooltipTrigger as="span" hidden :reference="target" />
    <TooltipPortal
      ><TooltipContent
        class="woo-tip"
        :side-offset="6"
        :collision-padding="8"
        hide-when-detached
        >{{ target.dataset.dateTip || target.dataset.overflow }}</TooltipContent
      ></TooltipPortal
    >
  </TooltipRoot>
</template>
