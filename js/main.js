import { closeItemDetail } from "./components/itemDetail.js";
import { closeModal } from "./components/modal.js";
import { bindMobileNavigation, closeMobileSidebar, renderSidebar } from "./components/sidebar.js";
import { openAbout } from "./pages/about.js";
import { bindAttributesPage, renderAttributesPage } from "./pages/attributes.js";
import { bindSyncPage, renderSyncPage } from "./pages/cloudSync.js";
import { bindSettingsPage, importJSON, renderSettingsPage } from "./pages/localData.js";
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
  home: [renderHome, bindOverview],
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
  renderSidebar();
  drawPage();
}
registerViews(drawApp, drawPage);
document.querySelector(".brand").onclick = (event) => {
  event.preventDefault();
  closeMobileSidebar();
  navigate("home");
};
on("aboutWuji", "click", openAbout);
on("importFile", "change", importJSON);

document.addEventListener("keydown", (event) => {
  if (
    !(event.ctrlKey || event.metaKey) ||
    event.key.toLowerCase() !== "k" ||
    event.altKey ||
    event.isComposing
  )
    return;
  if (document.querySelector(".modal,.item-detail-overlay.active")) return;
  event.preventDefault();
  closeMobileSidebar();
  if (state.page !== "home") navigate("home");
  const input = document.getElementById("globalSearch");
  input.focus();
  input.select();
  input.scrollIntoView({ block: "center" });
});
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    if (document.querySelector(".about-card, #installDone")) {
      closeModal();
      document
        .querySelector(window.matchMedia("(max-width:720px)").matches ? "#mobileMenuBtn" : "#aboutWuji")
        ?.focus();
      return;
    }
    if (document.querySelector("#qty, #batchValue")) return closeModal();
    const menu = document.querySelector(".system-actions-menu[open],.tag-filter-menu[open]");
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
drawApp();
window.scrollTo(0, initialScroll);
registerOffline();
