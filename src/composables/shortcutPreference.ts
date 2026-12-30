import { useLocalStorage } from "@vueuse/core";
export const singleKeys = useLocalStorage("woo_single_keys", true, {
  writeDefaults: false,
});
