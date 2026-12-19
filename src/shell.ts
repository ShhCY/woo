import { defineStore } from "pinia";
import { nextTick } from "vue";
export const useShell = defineStore("shell", {
  state: () => ({ collapsed: false, open: false }),
  actions: {
    close() {
      this.open = false;
    },
    async expand() {
      this.open = true;
      await nextTick();
      document
        .querySelector<HTMLElement>("#sidebar .nav-item.active")
        ?.focus({ preventScroll: true });
    },
  },
});
