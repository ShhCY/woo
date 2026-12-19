import { routes } from "../src/routes.ts";
import { UI_KEY } from "./config.js";
import { expandParents, getCategory, getSystem, getTag } from "./core/query.js";
import { SORT_OPTIONS } from "./services/search.js";
import { state } from "./state.js";
import { readJSON, writeJSON } from "./utils/storage.js";
import { render } from "./view.js";

// 浏览偏好与物品数据独立，按系统保存。
const pages = [
  "home",
  "search",
  "system",
  "tags",
  "attributes",
  "archive",
  "trash",
  "settings",
  "sync",
];
let preferences = readJSON(UI_KEY, {});
const viewKey = () =>
  state.page === "system" ? "system:" + state.systemId : state.page;
export function rememberPage() {
  const {
    page,
    systemId,
    categoryId,
    view,
    sort,
    categoryTreeMode,
    keyword,
    statuses,
    tagIds,
    tagMatch,
    overviewList,
  } = state;
  preferences.last = { page, systemId };
  preferences[viewKey()] = {
    categoryId,
    view,
    sort,
    categoryTreeMode,
    keyword,
    statuses,
    tagIds,
    tagMatch,
    overviewList,
    expanded: [...state.expandedCategories],
    scroll: document.querySelector(".main").scrollTop,
  };
  try {
    writeJSON(UI_KEY, preferences);
  } catch {}
}
export function restorePage(page, systemId) {
  state.selection = null;
  if (!pages.includes(page) || (page === "system" && !getSystem(systemId)))
    page = "home";
  state.page = page;
  state.systemId = page === "system" ? systemId : null;
  const saved = preferences[viewKey()] || {};
  const inSystem = (id) => systemId && getCategory(id)?.systemId === systemId;
  state.categoryId = inSystem(saved.categoryId) ? saved.categoryId : null;
  state.view = saved.view === "card" ? "card" : "list";
  state.sort = SORT_OPTIONS.has(saved.sort) ? saved.sort : "updatedAt-desc";
  state.categoryTreeMode = !!saved.categoryTreeMode;
  state.expandedCategories = new Set(
    Array.isArray(saved.expanded) ? saved.expanded.filter(inSystem) : [],
  );
  expandParents(state.categoryId, state.expandedCategories);
  state.keyword = typeof saved.keyword === "string" ? saved.keyword : "";
  state.statuses = [
    ...new Set(
      (Array.isArray(saved.statuses) ? saved.statuses : [saved.status]).filter(
        (x) => ["0", "1", "2", "3", "4"].includes(x),
      ),
    ),
  ];
  state.tagIds = Array.isArray(saved.tagIds)
    ? saved.tagIds.filter((id) => getTag(id))
    : [];
  state.tagMatch = saved.tagMatch === "AND" ? "AND" : "OR";
  state.overviewList = [
    "all",
    "quantity",
    "pending",
    "recent",
    "0",
    "1",
    "2",
    "3",
    "4",
  ].includes(saved.overviewList)
    ? saved.overviewList
    : "";
  state.selectedItemId = null;
  return Number(saved.scroll) || 0;
}
export function navigate(page, systemId = null) {
  rememberPage();
  const scroll = restorePage(page, systemId);
  if (page === "home") {
    state.keyword = "";
    state.overviewList = "";
  }
  render();
  document.querySelector(".main").scrollTo(0, page === "home" ? 0 : scroll);
  rememberPage();
}
export function resetNavigation() {
  preferences = {};
  restorePage("home", null);
  document.querySelector(".main").scrollTo(0, 0);
  rememberPage();
}
let saveViewTimer;
export function queueViewSave() {
  clearTimeout(saveViewTimer);
  saveViewTimer = setTimeout(rememberPage, 180);
}
document
  .querySelector(".main")
  .addEventListener("scroll", queueViewSave, { passive: true });
window.addEventListener("pagehide", rememberPage);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) rememberPage();
});
export function restoreLastPage() {
  if (location.hash.length > 2) {
    const route = routes.currentRoute.value;
    return restorePage(route.name, route.params.id);
  }
  return restorePage(preferences.last?.page, preferences.last?.systemId);
}
