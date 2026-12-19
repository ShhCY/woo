import { categoryRows } from "../components/categoryTree.js";
import {
  bindItemSelectionEvents,
  renderItemList,
} from "../components/itemList.js";
import { renderPageHeader } from "../components/pageHeader.js";
import { bindSortPicker, sortControl } from "../components/sortPicker.js";
import { bindStats, renderStats } from "../components/statistics.js";
import { statusChoices, statusHTML } from "../components/statusPicker.js";
import { tagChoices } from "../components/tagPicker.js";
import { STATUS } from "../config.js";
import { db } from "../core/database.js";
import { compareOrder } from "../core/model.js";
import { getCategory, getSystem } from "../core/query.js";
import { openCategoryManager } from "../forms/categoryForm.js";
import { openItemModal } from "../forms/itemForm.js";
import { deleteSystem, openSystemModal } from "../forms/systemForm.js";
import { queueViewSave } from "../router.js";
import { getFilteredItems } from "../services/search.js";
import { state } from "../state.js";
import { on } from "../utils/dom.js";
import { escapeHTML } from "../utils/format.js";
import { refreshSystemPage } from "../view.js";

export function renderSystemPage() {
  const system = getSystem(state.systemId);
  if (!system) return `<div class="empty">系统不存在或已删除</div>`;

  const items = getFilteredItems(system.id);
  const filterCount = state.statuses.length + state.tagIds.length;
  const action = `
    <details class="system-actions-menu">
      <summary class="btn">系统设置</summary>
      <div class="system-actions-popover">
        <button class="system-menu-action" id="editCurrentSystemBtn">编辑系统</button>
        <button class="system-menu-action danger" id="deleteCurrentSystemBtn">删除系统</button>
      </div>
    </details>
    <button class="btn primary" id="addItemBtn">新增物品</button>
  `;

  return `
    ${renderPageHeader(escapeHTML(system.name), action)}
    ${renderStats(system.id)}
    <div class="workspace">
    <aside id="treeDock">${renderCategoryStrip(system.id)}</aside>
    <dialog id="categorySheet"><button class="btn" id="closeTree">关闭</button></dialog>
    <section class="panel">
      <div class="inventory-tools">
        <div class="inventory-search">
          <input class="field" id="keywordInput" placeholder="搜索物品…" aria-label="系统内搜索" value="${escapeHTML(state.keyword)}">
          <button class="btn" id="openTree">分类</button><button class="btn" id="openFilters" aria-haspopup="dialog">筛选${filterCount ? ` (${filterCount})` : ""}</button>
        </div>
        <div class="inventory-display">
          ${sortControl(true)}
          <div class="view-toggle">
            <button class="${state.view === "list" ? "active" : ""}" data-view="list">列表</button>
            <button class="${state.view === "card" ? "active" : ""}" data-view="card">卡片</button>
          </div>
        </div>
      </div>
      <dialog id="inventoryFilters" aria-labelledby="filterTitle">
        <form method="dialog">
          <header><strong id="filterTitle">筛选</strong><button class="btn" value="cancel" aria-label="关闭">×</button></header>
          <fieldset><legend>物品状态</legend><div class="filter-options">
            ${[["", "全部"], ...statusChoices].map(([id, label]) => `<label class="tag-filter-option"><input type="checkbox" name="filterStatus" value="${id}" ${(id ? state.statuses.includes(id) : !state.statuses.length) ? "checked" : ""}>${id ? statusHTML(id) : `<span class="status status-0">${label}</span>`}</label>`).join("")}
          </div></fieldset>
          <fieldset><legend>标签</legend><div class="checkbox-list">${tagChoices("filterTag", state.tagIds)}</div></fieldset>
          <fieldset><legend>标签匹配</legend><div class="filter-options">
          ${[
            ["OR", "包含任一"],
            ["AND", "同时包含"],
          ]
            .map(
              ([id, label]) =>
                `<label class="tag-filter-option"><input type="radio" name="tagMatch" value="${id}" ${state.tagMatch === id ? "checked" : ""}>${label}</label>`,
            )
            .join("")}
          </div></fieldset>
          <footer><button type="button" class="btn" id="resetFilterDraft">重置</button><button class="btn primary" value="close">关闭</button></footer>
        </form>
      </dialog>
      <button id="clearFiltersBtn" hidden></button>
      <div id="itemListRoot">
        ${renderItemList(items)}
      </div>
    </section></div>
  `;
}

function renderCategoryStrip(systemId) {
  const categories = db.categories
    .filter((c) => c.systemId === systemId)
    .sort(compareOrder);
  const roots = categories.filter((c) => !c.parentId);

  const categoryContent = state.categoryTreeMode
    ? `<div class="category-tree-list">
         <button class="btn small category-tree-filter ${!state.categoryId ? "primary" : ""}" data-category-filter="">
           <span class="category-tree-label">全部分类</span>
         </button>
         ${categoryRows(categories, state.categoryId, state.expandedCategories, "filter") || `<div class="muted" style="padding:10px 4px">暂无分类，请先创建分类</div>`}
       </div>`
    : `<div class="category-strip-body">
         <button class="btn small ${!state.categoryId ? "primary" : ""}" data-category-filter="">全部分类</button>
         ${
           roots
             .map(
               (c) => `
           <button class="btn small ${state.categoryId === c.id ? "primary" : ""}" data-category-filter="${c.id}">
             ${escapeHTML(c.name)}
           </button>
         `,
             )
             .join("") || `<span class="muted">暂无分类</span>`
         }
       </div>`;

  return `
    <section class="panel">
      <div class="panel-header">
        <div class="panel-title">分类</div>
        <div class="actions" style="align-items:center">
          <label class="category-display-switch" title="切换分类展示方式">
            <span>顶级</span>
            <input type="checkbox" id="categoryTreeModeToggle" role="switch" aria-label="树状显示所有分类" ${state.categoryTreeMode ? "checked" : ""}>
            <span class="category-switch-track"></span>
            <span>树状</span>
          </label>
          <button class="btn small" id="manageCategoriesBtn">分类管理</button>
        </div>
      </div>
      <div class="panel-body">${categoryContent}</div>
    </section>
  `;
}
export function bindSystemPage() {
  const dock = document.getElementById("treeDock");
  const sheet = document.getElementById("categorySheet");
  on("openTree", "click", () => {
    sheet.append(dock.firstElementChild);
    sheet.showModal();
  });
  on("closeTree", "click", () => sheet.close());
  sheet.onclick = (e) => {
    if (e.target === sheet) sheet.close();
  };
  sheet.onclose = () => {
    const panel = sheet.querySelector(".panel");
    if (panel) dock.append(panel);
  };
  bindSortPicker(refreshSystemPage);
  bindStats((key) => {
    state.selection = null;
    state.statuses = STATUS[key] ? [key] : [];
    state.categoryId = null;
    state.keyword = "";
    state.tagIds = [];
    state.tagMatch = "OR";
    refreshSystemPage();
    document
      .getElementById("itemListRoot")
      ?.closest(".panel")
      ?.scrollIntoView({ block: "start" });
  });
  on("addItemBtn", "click", () =>
    openItemModal(state.systemId, state.categoryId),
  );
  on("editCurrentSystemBtn", "click", () => openSystemModal(state.systemId));
  on("deleteCurrentSystemBtn", "click", () => deleteSystem(state.systemId));

  on("manageCategoriesBtn", "click", () => {
    sheet.close();
    openCategoryManager(state.systemId);
  });
  on("categoryTreeModeToggle", "change", (event) => {
    state.categoryTreeMode = event.target.checked;
    if (!state.categoryTreeMode && getCategory(state.categoryId)?.parentId)
      state.categoryId = null;
    refreshSystemPage();
  });
  on("keywordInput", "input", (event) => {
    state.selection = null;
    state.keyword = event.target.value;
    queueViewSave();
    const cursor = event.target.selectionStart;
    const root = document.getElementById("itemListRoot");
    if (root) root.innerHTML = renderItemList(getFilteredItems(state.systemId));
    bindItemSelectionEvents();
    const input = document.getElementById("keywordInput");
    if (input) {
      input.focus();
      input.setSelectionRange(cursor, cursor);
    }
  });
  const dialog = document.getElementById("inventoryFilters");
  const trigger = document.getElementById("openFilters");
  trigger.onclick = () => {
    dialog.querySelector("form").reset();
    dialog.returnValue = "";
    dialog.showModal();
    const bounds = trigger.getBoundingClientRect();
    if (innerWidth >= 768) {
      dialog.style.left =
        Math.max(
          8,
          Math.min(bounds.left, innerWidth - dialog.offsetWidth - 8),
        ) + "px";
      dialog.style.top =
        Math.max(
          8,
          Math.min(bounds.bottom + 6, innerHeight - dialog.offsetHeight - 8),
        ) + "px";
    }
  };
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close();
  };
  on("resetFilterDraft", "click", () => {
    dialog
      .querySelectorAll("input")
      .forEach(
        (input) =>
          (input.checked =
            input.value === "" ||
            (input.name === "tagMatch" && input.value === "OR")),
      );
    dialog.dispatchEvent(new Event("change"));
  });
  dialog.onchange = (event) => {
    state.selection = null;
    const choices = [...dialog.querySelectorAll("[name=filterStatus]")];
    if (event.target === choices[0])
      choices.slice(1).forEach((el) => (el.checked = false));
    state.statuses = choices
      .slice(1)
      .filter((el) => el.checked)
      .map((el) => el.value);
    choices[0].checked = !state.statuses.length;
    state.tagIds = [...dialog.querySelectorAll("[name=filterTag]:checked")].map(
      (input) => input.value,
    );
    state.tagMatch = dialog.querySelector("[name=tagMatch]:checked").value;
    document.getElementById("itemListRoot").innerHTML = renderItemList(
      getFilteredItems(state.systemId),
    );
    bindItemSelectionEvents();
    queueViewSave();
  };
  dialog.onclose = () => {
    refreshSystemPage();
    document.getElementById("openFilters").focus({ preventScroll: true });
  };
  document.getElementById("itemListRoot").addEventListener("click", (event) => {
    const chip = event.target.closest("[data-remove-filter]");
    if (!chip) return;
    if (chip.dataset.removeFilter === "all") {
      state.statuses = [];
      state.tagIds = [];
      state.tagMatch = "OR";
    } else if (chip.dataset.removeFilter === "status")
      state.statuses = state.statuses.filter((x) => x !== chip.dataset.code);
    else state.tagIds = state.tagIds.filter((id) => id !== chip.dataset.tag);
    refreshSystemPage();
  });
  on("clearFiltersBtn", "click", () => {
    state.keyword = "";
    state.statuses = [];
    state.tagIds = [];
    state.tagMatch = "OR";
    state.categoryId = null;
    refreshSystemPage();
  });

  document.querySelectorAll("[data-view]").forEach((button) => {
    button.onclick = () => {
      state.view = button.dataset.view;
      refreshSystemPage();
    };
  });
  document.querySelectorAll("[data-toggle-category]").forEach((button) => {
    button.onclick = (event) => {
      event.stopPropagation();
      const reopen = sheet.open;
      const id = button.dataset.toggleCategory;
      if (state.expandedCategories.has(id)) state.expandedCategories.delete(id);
      else state.expandedCategories.add(id);
      refreshSystemPage();
      if (reopen) document.getElementById("openTree").click();
    };
  });
  document.querySelectorAll("[data-category-filter]").forEach((button) => {
    button.onclick = () => {
      state.selection = null;
      state.categoryId = button.dataset.categoryFilter || null;
      refreshSystemPage();
    };
  });
  bindItemSelectionEvents();
}
