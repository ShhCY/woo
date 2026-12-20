import { useShell } from "../shell";
import { nextTick } from "vue";
import { registerOffline } from "./pwa/install.ts";
import { navigate, queueViewSave } from "./router.ts";
import { state } from "./state.ts";
document
  .querySelector(".main")!
  .addEventListener("scroll", queueViewSave, { passive: true });
const shell = useShell();

document.addEventListener("keydown", async (event) => {
  if (
    !(event.ctrlKey || event.metaKey) ||
    event.key.toLowerCase() !== "k" ||
    event.altKey ||
    event.isComposing
  )
    return;
  if (document.querySelector("dialog[open],.modal,.item-detail-overlay.active"))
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
  if (document.querySelector("dialog[open]")) return;
  if (event.key === "Escape" && !event.isComposing) {
    event.preventDefault();
    const close = document.querySelector<HTMLButtonElement>(
      ".dialog-layer:not([inert]) [data-close]",
    );
    if (close) return close.click();
    if (document.querySelector(".sidebar.mobile-open")) {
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
document.addEventListener("keydown", async (event) => {
  if (
    event.defaultPrevented ||
    event.key !== "Tab" ||
    document.querySelector("dialog[open], .choice-popup")
  )
    return;
  const panel =
    document.querySelector(".dialog-layer:not([inert]) .modal") ||
    document.querySelector(".item-detail-overlay.active, .sidebar.mobile-open");
  if (!panel) return;
  const controls = [
    ...panel.querySelectorAll<HTMLElement>(
      'button,input,select,textarea,summary,a[href],[tabindex="0"]',
    ),
  ].filter((el) => !el.matches(":disabled") && el.getClientRects().length);
  const first = controls[0],
    last = controls.at(-1);
  if (!first) return;
  if (
    !panel.contains(document.activeElement) ||
    document.activeElement === (event.shiftKey ? first : last)
  ) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
});
