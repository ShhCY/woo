import { useLayout } from "../breakpoints";
import { watch } from "vue";
import { mainScroll } from "../composables/mainScroll";
import { hasOverlay } from "./components/overlays";
import { question } from "./components/feedback";
import { menu } from "./components/menu";
import { useShell } from "../shell";
import { useEventListener } from "@vueuse/core";
import { nextTick } from "vue";
import { registerOffline } from "./pwa/update.ts";
import { navigate, queueViewSave } from "./router.ts";
import { state } from "./state.ts";
useEventListener(mainScroll, "scroll", queueViewSave, { passive: true });
const shell = useShell();

useEventListener(document, "keydown", async (event) => {
  if (
    !(event.ctrlKey || event.metaKey) ||
    event.key.toLowerCase() !== "k" ||
    event.altKey ||
    event.isComposing
  )
    return;
  if (hasOverlay() || question.value || menu.value) return;
  event.preventDefault();
  shell.close();
  if (state.page !== "search") await navigate("search");
  nextTick(() => {
    const input = document.querySelector<HTMLInputElement>("#globalSearch");
    if (!input) return;
    input.focus();
    input.select();
    input.scrollIntoView({ block: "center" });
  });
});
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
registerOffline();

const { desktop } = useLayout();
watch(desktop, (wide) => {
  if (wide) shell.close();
});
