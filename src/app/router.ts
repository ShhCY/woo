import { useDebounceFn } from "@vueuse/core";
import { mainScroll, scrollMain } from "../composables/mainScroll";
import { menu, dismissPopup } from "./components/menu.ts";
import { dismissTopOverlay } from "../composables/useBackDismiss";
import { dismissQuestion } from "./components/feedback";
import { nextTick } from "vue";
import { routes } from "../routes.ts";
import { UI_KEY } from "./config.ts";
import { expandParents, getCategory, getSystem, getTag } from "./core/query.ts";
import { isItemSort } from "./services/search.ts";
import { state } from "./state.ts";
import { readJSON, writeJSON } from "./repositories/storage.ts";
import { loadWarning } from "./core/database";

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
type Pref = Partial<typeof state> & {
  expanded?: string[];
  scroll?: number;
  status?: string;
};
let preferences = readJSON<Record<string, Pref>>(UI_KEY, {});
const viewKey = () =>
  state.page === "system" ? "system:" + state.systemId : state.page;
export function rememberPage() {
  const {
    page,
    systemId,
    categoryId,
    categoryScope,
    excludeTags,
    excludeStatus,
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
    categoryScope,
    excludeTags,
    excludeStatus,
    view,
    sort,
    categoryTreeMode,
    keyword,
    statuses,
    tagIds,
    tagMatch,
    overviewList,
    expanded: [...state.expandedCategories],
    scroll: mainScroll.value?.scrollTop ?? 0,
  };
  try {
    writeJSON(UI_KEY, preferences);
  } catch {}
}
export function restorePage(page: unknown, systemId: unknown) {
  state.selection = null;
  if (
    typeof page !== "string" ||
    !pages.includes(page) ||
    (page === "system" && !getSystem(systemId))
  )
    page = "home";
  state.page = String(page);
  state.systemId = page === "system" ? String(systemId) : null;
  const saved = preferences[viewKey()] || {};
  const inSystem = (id: unknown) =>
    systemId && getCategory(id)?.systemId === systemId;
  state.categoryId = inSystem(saved.categoryId)
    ? (saved.categoryId ?? null)
    : null;
  state.categoryScope =
    !state.categoryId &&
    (saved.categoryScope === "categorized" ||
      saved.categoryScope === "uncategorized")
      ? saved.categoryScope
      : "all";
  state.excludeTags = saved.excludeTags === true;
  state.excludeStatus = saved.excludeStatus === true;
  state.view = saved.view === "card" ? "card" : "list";
  state.sort = isItemSort(saved.sort) ? saved.sort : "updatedAt-desc";
  state.categoryTreeMode = !!saved.categoryTreeMode;
  state.expandedCategories = new Set(
    Array.isArray(saved.expanded) ? saved.expanded.filter(inSystem) : [],
  );
  expandParents(state.categoryId, state.expandedCategories);
  state.keyword = typeof saved.keyword === "string" ? saved.keyword : "";
  state.statuses = [
    ...new Set(
      (Array.isArray(saved.statuses)
        ? saved.statuses
        : [saved.status ?? ""]
      ).filter((x) => ["0", "1", "2", "3", "4"].includes(x)),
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
  ].includes(saved.overviewList ?? "")
    ? saved.overviewList!
    : "";
  state.selectedItemId = null;
  return Number(saved.scroll) || 0;
}
function target() {
  return {
    name: state.page,
    params: state.systemId ? { id: state.systemId } : {},
  };
}
export async function initNavigation() {
  const scroll = loadWarning
    ? restorePage("settings", null)
    : restoreLastPage();
  const list =
    state.page === "home"
      ? String(routes.currentRoute.value.query.list ?? "")
      : "";
  if (["all", "quantity", "0", "1", "2", "3", "4"].includes(list))
    state.overviewList = list;
  await routes.replace({
    ...target(),
    query:
      state.page === "home" && state.overviewList
        ? { list: state.overviewList }
        : {},
  });
  routes.beforeEach(() => {
    if (menu.value) {
      dismissPopup(true);
      return false;
    }
    if (dismissQuestion() || dismissTopOverlay()) return false;
  });
  let overviewScroll = 0;
  routes.afterEach((to, _from, failure) => {
    if (failure) return;
    if (_from.name === "home" && !_from.query.list)
      overviewScroll = mainScroll.value?.scrollTop ?? 0;
    rememberPage();
    const top = restorePage(to.name, to.params.id);
    if (state.page !== to.name) {
      void routes.replace(target());
      return;
    }
    if (state.page === "home") {
      state.keyword = "";
      const code = String(to.query.list ?? "");
      state.overviewList = [
        "all",
        "quantity",
        "0",
        "1",
        "2",
        "3",
        "4",
      ].includes(code)
        ? code
        : "";
    }
    nextTick(() => {
      scrollMain(
        state.page === "home" ? (state.overviewList ? 0 : overviewScroll) : top,
      );
      rememberPage();
    });
  });
  return scroll;
}
export function navigate(page: string, systemId: string | null = null) {
  if (page === "home" && state.page === "home") {
    state.overviewList = "";
    state.keyword = "";
    scrollMain();
  }
  return routes.push({ name: page, params: systemId ? { id: systemId } : {} });
}
export function resetNavigation() {
  preferences = {};
  restorePage("home", null);
  void routes.replace(target());
  scrollMain();
  rememberPage();
}
const saveView = useDebounceFn(rememberPage, 180);
export function queueViewSave() {
  void saveView();
}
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
