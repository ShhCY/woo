import { routes } from "../routes.ts";
import { useShell } from "../shell.ts";

import { loadWarning } from "./core/database.ts";
import { reportError } from "./components/feedback.ts";

import { nextTick } from "vue";
import { showPage } from "../page.ts";
import Overview from "../pages/Overview.vue";
import System from "../pages/System.vue";
import Definitions from "../pages/Definitions.vue";
import Records from "../pages/Records.vue";
import LocalData from "../pages/LocalData.vue";
import CloudSync from "../pages/CloudSync.vue";
import { registerOffline } from "./pwa/install.ts";
import { navigate, queueViewSave, restoreLastPage } from "./router.ts";
import { state } from "./state.ts";
import { registerViews } from "./view.ts";

const views = {
  home: Overview,
  search: Overview,
  system: System,
  tags: Definitions,
  attributes: Definitions,
  archive: Records,
  trash: Records,
  settings: LocalData,
  sync: CloudSync,
};
function drawPage() {
  showPage(views[state.page as keyof typeof views]);

  queueViewSave();
}
function drawApp() {
  const target = {
    name: state.page,
    params: state.page === "system" ? { id: state.systemId } : {},
  };
  if (routes.resolve(target).path !== routes.currentRoute.value.path)
    void routes.push(target);

  drawPage();
}
registerViews(drawApp, drawPage);
document
  .querySelector(".main")!
  .addEventListener("scroll", queueViewSave, { passive: true });
const shell = useShell();

document.addEventListener("keydown", (event) => {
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
  if (state.page !== "search") navigate("search");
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
const initialScroll = restoreLastPage();
routes.afterEach((route, _from, failure) => {
  if (
    !failure &&
    (route.name !== state.page || (route.params.id ?? null) !== state.systemId)
  )
    navigate(String(route.name), String(route.params.id || "") || null);
});
drawApp();
nextTick(() => document.querySelector(".main")!.scrollTo(0, initialScroll));
registerOffline();
if (loadWarning) reportError(loadWarning);

const desktop = matchMedia("(min-width:1024px)");
desktop.addEventListener("change", () => {
  if (desktop.matches) shell.close();
});
document.addEventListener("keydown", (event) => {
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
