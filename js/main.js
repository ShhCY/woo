import { routes } from "../src/routes.ts";
import { openSystemModal } from "./forms/systemForm.js";
import { renderRecords, bindRecords } from "./pages/records.js";
import { loadWarning } from "./core/database.js";
import { reportError } from "./components/feedback.js";
import { closeItemDetail } from "./components/itemDetail.js";
import { closeModal } from "./components/modal.js";
import {
  bindMobileNavigation,
  closeMobileSidebar,
  renderSidebar,
} from "./components/sidebar.js";
import { openAbout } from "./pages/about.js";
import {
  bindAttributesPage,
  renderAttributesPage,
} from "./pages/attributes.js";
import { bindSyncPage, renderSyncPage } from "./pages/cloudSync.js";
import {
  bindSettingsPage,
  importJSON,
  renderSettingsPage,
} from "./pages/localData.js";
import { bindOverview, renderHome } from "./pages/overview.js";
import { bindSystemPage, renderSystemPage } from "./pages/system.js";
import { bindTagsPage, renderTagsPage } from "./pages/tags.js";
import { registerOffline } from "./pwa/install.js";
import { navigate, queueViewSave, restoreLastPage } from "./router.js";
import { state } from "./state.js";
import { on } from "./utils/dom.js";
import { registerViews } from "./view.js";

// 每个页面只绑定自身的动态内容，常驻 DOM 事件在启动时绑定一次。
const views = {
  archive: [renderRecords, bindRecords],
  trash: [renderRecords, bindRecords],
  home: [renderHome, bindOverview],
  search: [renderHome, bindOverview],
  system: [renderSystemPage, bindSystemPage],
  tags: [renderTagsPage, bindTagsPage],
  attributes: [renderAttributesPage, bindAttributesPage],
  settings: [renderSettingsPage, bindSettingsPage],
  sync: [renderSyncPage, bindSyncPage],
};
function drawPage() {
  const [template, bind] = views[state.page];
  document.getElementById("appContent").innerHTML = template();
  bindMobileNavigation();
  bind();
  queueViewSave();
}
function drawApp() {
  const target = {
    name: state.page,
    params: state.page === "system" ? { id: state.systemId } : {},
  };
  if (routes.resolve(target).path !== routes.currentRoute.value.path)
    void routes.push(target);
  renderSidebar();
  drawPage();
}
registerViews(drawApp, drawPage);
document.querySelector(".brand").onclick = (event) => {
  event.preventDefault();
  closeMobileSidebar();
  navigate("home");
};
on("createSystem", "click", () => {
  closeMobileSidebar();
  openSystemModal();
});
on("aboutWoo", "click", openAbout);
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
  closeMobileSidebar();
  if (state.page !== "search") navigate("search");
  const input = document.getElementById("globalSearch");
  input.focus();
  input.select();
  input.scrollIntoView({ block: "center" });
});
document.addEventListener("keydown", function (event) {
  if (document.querySelector("dialog[open]")) return;
  if (event.key === "Escape" && !event.isComposing) {
    event.preventDefault();
    if (document.querySelector(".about-card, #installDone")) {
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
      closeMobileSidebar();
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
document.querySelector(".main").scrollTo(0, initialScroll);
registerOffline();
if (loadWarning) reportError(loadWarning);

document.addEventListener("click", (event) => {
  const action = event.target.closest("[data-empty]");
  if (action?.dataset.empty === "backToOverview") {
    const input = document.getElementById("globalSearch");
    input.value = "";
    input.dispatchEvent(new Event("input"));
    input.focus();
  } else if (action) document.getElementById(action.dataset.empty)?.click();
});
const desktop = matchMedia("(min-width:1024px)");
desktop.addEventListener("change", () => {
  if (desktop.matches) closeMobileSidebar();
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
