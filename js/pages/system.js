import { categoryRows } from "../components/categoryTree.js";
import { bindItemSelectionEvents, renderItemList } from "../components/itemList.js";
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
    ${renderCategoryStrip(system.id)}
    <section class="panel">
      <div class="toolbar">
        <input class="field search" id="keywordInput" placeholder="搜索名称、描述、分类、标签或属性值" aria-label="系统内搜索" value="${escapeHTML(state.keyword)}">
        <details class="tag-filter-menu status-filter-menu" id="statusFilterMenu">
          <summary class="field tag-filter-summary">状态筛选${state.status ? `（${escapeHTML(STATUS[state.status]?.name || "已选")}）` : ""}</summary>
          <div class="tag-filter-popover status-filter-popover">
            <div class="tag-filter-options">
              <label class="tag-filter-option"><input type="radio" name="filterStatus" value="" ${!state.status ? "checked" : ""}>全部状态</label>
              ${statusChoices
                .map(
                  ([k]) =>
                    `<label class="tag-filter-option"><input type="radio" name="filterStatus" value="${k}" ${state.status === k ? "checked" : ""}>${statusHTML(k)}</label>`,
                )
                .join("")}
            </div>
          </div>
        </details>
        <details class="tag-filter-menu" id="tagFilterMenu">
          <summary class="field tag-filter-summary">标签筛选${state.tagIds.length ? `（${state.tagIds.length}）` : ""}</summary>
          <div class="tag-filter-popover">
            <div class="tag-filter-heading">标签选择</div>
            <div class="checkbox-list">${tagChoices("filterTag", state.tagIds)}</div>
            <div class="tag-filter-heading">标签关系</div>
            <div class="tag-filter-mode">
              <label><input type="radio" name="tagMatch" value="AND" ${state.tagMatch === "AND" ? "checked" : ""}> 与（同时包含）</label>
              <label><input type="radio" name="tagMatch" value="OR" ${state.tagMatch === "OR" ? "checked" : ""}> 或（包含任一）</label>
            </div>
          </div>
        </details>
        <button class="btn small" id="clearFiltersBtn">清除筛选</button>
        <div class="toolbar-spacer"></div>
        <div class="list-tools">
          <button class="btn" id="toggleBatch">${state.selection ? "退出批量" : "批量操作"}</button>
          ${sortControl()}
          <div class="view-toggle">
            <button class="${state.view === "list" ? "active" : ""}" data-view="list">列表</button>
            <button class="${state.view === "card" ? "active" : ""}" data-view="card">卡片</button>
          </div>
        </div>
      </div>
      <div id="itemListRoot">
        ${renderItemList(items)}
      </div>
    </section>
  `;
}

function renderCategoryStrip(systemId) {
  const categories = db.categories.filter((c) => c.systemId === systemId).sort(compareOrder);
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
  bindSortPicker(refreshSystemPage);
  bindStats((key) => {
    state.status = STATUS[key] ? key : "";
    state.categoryId = null;
    state.keyword = "";
    state.tagIds = [];
    state.tagMatch = "OR";
    refreshSystemPage();
    document.getElementById("itemListRoot")?.closest(".panel")?.scrollIntoView({ block: "start" });
  });
  on("addItemBtn", "click", () => openItemModal(state.systemId, state.categoryId));
  on("editCurrentSystemBtn", "click", () => openSystemModal(state.systemId));
  on("deleteCurrentSystemBtn", "click", () => deleteSystem(state.systemId));

  on("manageCategoriesBtn", "click", () => openCategoryManager(state.systemId));
  on("categoryTreeModeToggle", "change", (event) => {
    state.categoryTreeMode = event.target.checked;
    if (!state.categoryTreeMode && getCategory(state.categoryId)?.parentId) state.categoryId = null;
    refreshSystemPage();
  });
  on("keywordInput", "input", (event) => {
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
  document.querySelectorAll('input[name="filterStatus"]').forEach((input) => {
    input.onclick = () => {
      input.closest("details").open = false;
    };
    input.onchange = () => {
      state.status = input.value;
      refreshSystemPage();
    };
  });
  document.querySelectorAll('input[name="filterTag"]').forEach((input) => {
    input.onchange = () => {
      state.tagIds = [...document.querySelectorAll('input[name="filterTag"]:checked')].map((x) => x.value);
      refreshSystemPage();
    };
  });
  document.querySelectorAll('input[name="tagMatch"]').forEach((input) => {
    input.onchange = () => {
      state.tagMatch = input.value;
      refreshSystemPage();
    };
  });
  on("clearFiltersBtn", "click", () => {
    state.keyword = "";
    state.status = "";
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
      const id = button.dataset.toggleCategory;
      if (state.expandedCategories.has(id)) state.expandedCategories.delete(id);
      else state.expandedCategories.add(id);
      refreshSystemPage();
    };
  });
  document.querySelectorAll("[data-category-filter]").forEach((button) => {
    button.onclick = () => {
      state.categoryId = button.dataset.categoryFilter || null;
      refreshSystemPage();
    };
  });
  bindItemSelectionEvents();
}
