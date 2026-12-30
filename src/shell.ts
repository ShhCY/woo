import { createEventHook, useLocalStorage } from "@vueuse/core";
import { defineStore } from "pinia";

export const searchFocus = createEventHook<void>();
export const navigationFocus = createEventHook<boolean>();
export const useShell = defineStore("shell", {
  state: () => ({
    collapsed: useLocalStorage("woo_sidebar_collapsed", false, {
      writeDefaults: false,
    }),
    open: false,
  }),
  actions: {
    close() {
      this.open = false;
    },
    expand() {
      this.open = true;
    },
  },
});
