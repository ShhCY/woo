import { useLayout } from "../breakpoints";
import { mainScroll } from "../composables/mainScroll";
import { hasOverlay } from "./components/overlays";
import { question } from "./components/feedback";
import { menu } from "./components/menu";
import { useShell, searchFocus } from "../shell";
import { useEventListener, onKeyStroke } from "@vueuse/core";
import { nextTick, watch } from "vue";
import { registerOffline } from "./pwa/update.ts";
import { navigate, queueViewSave } from "./router.ts";
import { state } from "./state.ts";
useEventListener(mainScroll, "scroll", queueViewSave, { passive: true });
const shell = useShell();

onKeyStroke(["k", "K"], async (event) => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing)
    return;
  if (hasOverlay() || question.value || menu.value) return;
  event.preventDefault();
  shell.close();
  if (state.page !== "search") await navigate("search");
  await nextTick();
  await searchFocus.trigger();
});
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
registerOffline();

const { desktop } = useLayout();
watch(desktop, (wide) => {
  if (wide) shell.close();
});
