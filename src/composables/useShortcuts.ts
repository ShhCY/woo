import { createEventHook, onKeyStroke, useLocalStorage } from "@vueuse/core";
import { nextTick } from "vue";
import { state } from "../app/state";
import { inventoryStore } from "../app/core/database";
import { getFilteredItems } from "../app/services/search";
import { hasOverlay } from "../app/components/overlays";
import { question } from "../app/components/feedback";
import { menu } from "../app/components/menu";
import { openModal, panels } from "../app/components/modal";
import { openItemModal } from "../app/forms/itemForm";
import { navigate } from "../app/router";
import { useShell, searchFocus } from "../shell";

export const singleKeys = useLocalStorage("woo_single_keys", true, {
  writeDefaults: false,
});
export const keys = {
  n: "新增物品",
  "/": "搜索",
  "[": "切换导航",
  "?": "快捷键帮助",
  f: "筛选",
  s: "排序",
  v: "切换列表与卡片",
  b: "进入或退出批量操作",
  e: "编辑物品",
  d: "复制新增",
};
async function globalSearch() {
  useShell().close();
  if (state.page !== "search") await navigate("search");
  await nextTick();
  await searchFocus.trigger();
}
export const commandKey = createEventHook<"[" | "e" | "d" | "s" | "f">();
export function useShortcuts() {
  const shell = useShell();
  onKeyStroke((event) => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.keyCode === 229 ||
      event.altKey ||
      event.repeat ||
      question.value ||
      menu.value ||
      document.querySelector('[role="menu"],[role="listbox"]')
    )
      return;
    const target = event.target;
    const editing =
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        target.matches('input,textarea,select,[role="textbox"]'));
    const key = event.key.toLowerCase();
    const command = event.ctrlKey || event.metaKey;
    const panel = panels.value.at(-1)?.data;
    const system = state.page === "system";
    if (
      command &&
      !event.shiftKey &&
      key === "enter" &&
      panel &&
      target instanceof HTMLElement
    ) {
      const form = target.closest<HTMLFormElement>(
        ".dialog-layer:not([inert]) form.modal",
      );
      if (
        form?.querySelector('button[type="submit"]:not(:disabled)') &&
        !(panel.kind === "batch" && panel.op === "delete")
      ) {
        event.preventDefault();
        form.requestSubmit();
      }
      return;
    }
    if (command && !event.shiftKey && key === "k" && !hasOverlay()) {
      event.preventDefault();
      void globalSearch();
      return;
    }
    if (editing) {
      if (key === "escape" && !hasOverlay() && target instanceof HTMLElement)
        target.blur();
      return;
    }
    if (
      panel?.kind === "detail" &&
      singleKeys.value &&
      !command &&
      !event.shiftKey &&
      (key === "d" || key === "e")
    ) {
      event.preventDefault();
      void commandKey.trigger(key);
      return;
    }
    if (hasOverlay() || panel || inventoryStore.warning) {
      if (key === "[" && shell.open && singleKeys.value && !command)
        shell.close();
      return;
    }
    if (
      system &&
      state.selection &&
      command &&
      key === "a" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      state.selection = new Set(
        getFilteredItems(state.systemId).map((i) => i.id),
      );
      return;
    }
    if (command) return;
    if (key === "escape" && state.selection) {
      state.selection = null;
      return;
    }
    if (!singleKeys.value || (event.shiftKey && key !== "?")) return;
    if (system && key === "b") {
      event.preventDefault();
      state.selection = state.selection ? null : new Set<string>();
      return;
    }
    if (key === "?") {
      event.preventDefault();
      openModal({ kind: "shortcuts" });
      return;
    }
    if (key === "[") {
      event.preventDefault();
      void commandKey.trigger(key);
      return;
    }
    if (state.selection) return;
    if (key === "n") {
      event.preventDefault();
      openItemModal(state.systemId, system ? state.categoryId : null);
      return;
    }
    if (key === "/") {
      event.preventDefault();
      if (["system", "trash", "archive", "search"].includes(state.page))
        void searchFocus.trigger();
      else void globalSearch();
      return;
    }
    if (!system) return;
    if (key === "f" || key === "s") void commandKey.trigger(key);
    else if (key === "v") state.view = state.view === "card" ? "list" : "card";
    else return;
    event.preventDefault();
  });
}
