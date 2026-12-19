import { routes } from "../src/routes.ts";
import { useShell } from "../src/shell.ts";

import { loadWarning } from "./core/database.js";
import { reportError } from "./components/feedback.js";
import { closeItemDetail } from "./components/itemDetail.js";
import { closeModal } from "./components/modal.js";
import { importJSON } from "./services/localData.js";
import { nextTick } from "vue";
import { showPage } from "../src/page.ts";
import Overview from "../src/pages/Overview.vue";
import System from "../src/pages/System.vue";
import Definitions from "../src/pages/Definitions.vue";
import Records from "../src/pages/Records.vue";
import LocalData from "../src/pages/LocalData.vue";
import CloudSync from "../src/pages/CloudSync.vue";
import { registerOffline } from "./pwa/install.js";
import { navigate, queueViewSave, restoreLastPage } from "./router.js";
import { state } from "./state.js";
import { on } from "./utils/dom.js";
import { registerViews } from "./view.js";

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
  showPage(views[state.page]);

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
  .querySelector(".main")
  .addEventListener("scroll", queueViewSave, { passive: true });
const shell = useShell();
on("importFile", "change", importJSON);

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
    const input = document.getElementById("globalSearch");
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
    if (document.querySelector("#installDone")) {
      closeModal();
      document
        .querySelector(
          window.matchMedia("(max-width:1023px)").matches
            ? "#mobileMenuBtn"
            : "#aboutWoo",
        )
        ?.focus();
      return;
    }
    if (document.getElementById("modalCloseBtn"))
      return document.getElementById("modalCloseBtn").click();
    const menu = document.querySelector(
      ".system-actions-menu[open],.tag-filter-menu[open]",
    );
    if (menu) {
      menu.open = false;
      menu.querySelector("summary").focus();
      return;
    }
    if (document.querySelector(".sidebar.mobile-open")) {
      shell.close();
      document.getElementById("mobileMenuBtn")?.focus();
      return;
    }
    closeItemDetail();
  }
});
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
const initialScroll = restoreLastPage();
routes.afterEach((route, from, failure) => {
  if (
    !failure &&
    (route.name !== state.page || (route.params.id ?? null) !== state.systemId)
  )
    navigate(route.name, route.params.id);
});
drawApp();
nextTick(() => document.querySelector(".main").scrollTo(0, initialScroll));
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
    document.querySelector(".modal") ||
    document.querySelector(".item-detail-overlay.active, .sidebar.mobile-open");
  if (!panel) return;
  const controls = [
    ...panel.querySelectorAll(
      'button,input,select,textarea,summary,a[href],[tabindex="0"]',
    ),
  ].filter((el) => !el.disabled && el.getClientRects().length);
  const first = controls[0],
    last = controls.at(-1);
  if (!first) return;
  if (
    !panel.contains(document.activeElement) ||
    document.activeElement === (event.shiftKey ? first : last)
  ) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
});
