import { useShell } from "../shell";
import { useEventListener } from "@vueuse/core";
import { nextTick } from "vue";
import { registerOffline } from "./pwa/install.ts";
import { navigate, queueViewSave } from "./router.ts";
import { state } from "./state.ts";
document
  .querySelector(".main")!
  .addEventListener("scroll", queueViewSave, { passive: true });
const shell = useShell();

useEventListener(document, "keydown", async (event) => {
  if (
    !(event.ctrlKey || event.metaKey) ||
    event.key.toLowerCase() !== "k" ||
    event.altKey ||
    event.isComposing
  )
    return;
  if (
    document.querySelector(
      "dialog[open],.modal,.woo-sheet,.confirm-dialog,#inventoryFilters",
    )
  )
    return;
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
document.addEventListener("keydown", function (event) {
  if (
    event.defaultPrevented ||
    document.querySelector(
      "dialog[open],.confirm-dialog,.modal,.choice-popup,.woo-more",
    )
  )
    return;
  if (event.key === "Escape" && !event.isComposing) {
    if (document.querySelector(".sidebar.mobile-open")) {
      event.preventDefault();
      shell.close();
      document.getElementById("mobileMenuBtn")?.focus();
      return;
    }
  }
});
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
registerOffline();

const desktop = matchMedia("(min-width:1024px)");
desktop.addEventListener("change", () => {
  if (desktop.matches) shell.close();
});
