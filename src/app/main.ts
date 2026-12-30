import { useLayout } from "../breakpoints";
import { mainScroll } from "../composables/mainScroll";

import { useShell } from "../shell";
import { useEventListener } from "@vueuse/core";
import { watch } from "vue";
import { registerOffline } from "./pwa/registration";
import { queueViewSave } from "./router.ts";
useEventListener(mainScroll, "scroll", queueViewSave, { passive: true });
const shell = useShell();

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
registerOffline();

const { desktop } = useLayout();
watch(desktop, (wide) => {
  if (wide) shell.close();
});
