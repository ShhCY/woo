import { menu, dismissPopup } from "./components/menu.ts";
import { useShell } from "../shell";
import { nextTick } from "vue";
import { routes } from "../routes.ts";
import { UI_KEY } from "./config.ts";
import { expandParents, getCategory, getSystem, getTag } from "./core/query.ts";
import { SORT_OPTIONS } from "./services/search.ts";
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
    scroll: document.querySelector(".main")!.scrollTop,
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
  state.view = saved.view === "card" ? "card" : "list";
  state.sort = SORT_OPTIONS.has(saved.sort ?? "")
    ? saved.sort!
    : "updatedAt-desc";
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
  await routes.replace(target());
  routes.beforeEach(() => {
    if (menu.value) {
      dismissPopup(true);
      return false;
    }
    const alert = document.querySelector<HTMLButtonElement>(
      ".confirm-dialog [value=cancel],.confirm-dialog [value=ok]",
    );
    if (alert) {
      alert.click();
      return false;
    }
    const sheet = document.querySelector<HTMLElement>(".woo-sheet");
    if (sheet) {
      sheet.dispatchEvent(new Event("woo-dismiss"));
      return false;
    }
    const about = document.querySelector<HTMLButtonElement>(
      ".about-dialog [aria-label=关闭]",
    );
    if (about) {
      about.click();
      return false;
    }
    const close = document.querySelector<HTMLElement>(
      ".dialog-layer:not([inert]) [data-close]",
    );
    if (close) {
      close.click();
      return false;
    }
    const shell = useShell();
    if (shell.open) {
      shell.close();
      return false;
    }
  });
  let overviewScroll = 0;
  routes.afterEach((to, _from, failure) => {
    if (failure) return;
    if (_from.name === "home" && !_from.query.list)
      overviewScroll = document.querySelector(".main")?.scrollTop ?? 0;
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
      document
        .querySelector(".main")
        ?.scrollTo(
          0,
          state.page === "home"
            ? state.overviewList
              ? 0
              : overviewScroll
            : top,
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
    document.querySelector(".main")?.scrollTo(0, 0);
  }
  return routes.push({ name: page, params: systemId ? { id: systemId } : {} });
}
export function resetNavigation() {
  preferences = {};
  restorePage("home", null);
  void routes.replace(target());
  document.querySelector(".main")!.scrollTo(0, 0);
  rememberPage();
}
let saveViewTimer: ReturnType<typeof setTimeout>;
export function queueViewSave() {
  clearTimeout(saveViewTimer);
  saveViewTimer = setTimeout(rememberPage, 180);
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
