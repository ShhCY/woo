import { openModal, closeModal } from "../components/modal.js";
import { deleteSystem } from "../forms/systemForm.js";
import { updateDB } from "../core/database.js";
import { current } from "../core/lifecycle.js";
import { archiveDialog } from "./records.js";
import { renderPageHeader } from "../components/pageHeader.js";
import { bindRow, quickFields } from "../components/quickEdit.js";
import { bindSortPicker, sortControl } from "../components/sortPicker.js";
import { bindStats, renderStats } from "../components/statistics.js";
import { OVERVIEW_LIMIT, STATUS } from "../config.js";
import { db } from "../core/database.js";
import { compareOrder } from "../core/model.js";
import { getCategoryPath, getSystem } from "../core/query.js";
import { openItemModal } from "../forms/itemForm.js";
import { openSystemModal } from "../forms/systemForm.js";
import { navigate, queueViewSave } from "../router.js";
import { matchesItem, sortItems } from "../services/search.js";
import { itemCount } from "../services/statistics.js";
import { state } from "../state.js";
import { formatDate, shortDate } from "../utils/date.js";
import { on } from "../utils/dom.js";
import { escapeHTML } from "../utils/format.js";
import { render } from "../view.js";

function overviewPanel(key, items, expanded = false) {
  const title =
    {
      search: "搜索结果",
      all: "全部物品",
      quantity: "物品数量明细",
      recent: "最近更新",
      pending: "待办事项",
    }[key] || STATUS[key]?.name;
  const rows = expanded ? items : items.slice(0, OVERVIEW_LIMIT);
  const action = expanded
    ? '<button class="list-link" id="backToOverview">返回总览</button>'
    : items.length > OVERVIEW_LIMIT
      ? `<button class="list-link" data-more="${key}" aria-label="查看全部${title}">查看全部</button>`
      : "";
  return `<section class="panel" data-overview="${key}">
    <div class="panel-header result-header">
      <div class="panel-title">${title} <span class="muted">（${items.length}）</span></div>
      ${expanded ? sortControl() : ""}${action}
    </div>
    <div class="panel-body recent-list">
      ${
        rows
          .map(
            (item) => `
        <div class="recent-row" data-open-item="${escapeHTML(item.id)}">
          <span class="item-avatar emoji-avatar">${escapeHTML(item.avatar || "📦")}</span>
          <button type="button" class="recent-main">
            <span class="recent-name" title="${escapeHTML(item.name)}">${escapeHTML(item.name)}</span>
            <span class="recent-meta">${escapeHTML(getSystem(item.systemId)?.name || "未知系统")}${key === "recent" || key === "pending" ? "" : " · " + escapeHTML(getCategoryPath(item.categoryId) || "未分类")}</span>
          </button>
          <span class="recent-end">${
            item.archivedAt
              ? "已归档"
              : key === "recent"
                ? `<time title="${formatDate(item.updatedAt)}">${shortDate(item.updatedAt)}</time>`
                : quickFields(item, "status") +
                  (key === "pending" ? "" : quickFields(item, "quantity"))
          }</span>
        </div>`,
          )
          .join("") ||
        `<div class="empty">${key === "pending" ? "暂无待办事项" : "未找到符合条件的物品"}${key === "search" ? '<button class="btn" data-empty="backToOverview">清除筛选</button>' : ""}</div>`
      }
    </div>
  </section>`;
}

export function renderHome() {
  if (state.page !== "search")
    return (
      renderPageHeader(
        "总览",
        '<button class="btn primary" id="homeAddBtn" aria-label="新增物品">＋</button>',
      ) +
      '<div id="overviewBody">' +
      renderOverviewBody() +
      "</div>"
    );
  return `${renderPageHeader("搜索")}
    <div class="global-search">
      <input type="search" id="globalSearch" class="field" aria-label="全局搜索" placeholder="搜索物品、系统、分类、标签或属性值" value="${escapeHTML(state.keyword)}">
      <label><input type="checkbox" id="searchArchives" ${state.searchArchives ? "checked" : ""}> 包含归档</label><kbd>Ctrl / ⌘ + K</kbd>
    </div>
    <div id="overviewBody">${renderOverviewBody()}</div>`;
}
function renderOverviewBody() {
  if (state.page === "search" && !state.keyword.trim()) return "";
  if (state.keyword.trim()) {
    return overviewPanel(
      "search",
      sortItems(
        db.items
          .filter(
            (i) =>
              current(i) ||
              (state.searchArchives && i.archivedAt && !i.deletedAt),
          )
          .filter((item) => matchesItem(item, state.keyword)),
      ),
      true,
    );
  }
  const systems = db.systems.slice().sort(compareOrder);
  const recent = sortItems(db.items.filter(current), "updatedAt-desc");
  const pending = recent.filter((x) => [1, 2, 3].includes(x.status));
  const key = state.overviewList;
  const header = renderStats();
  if (key) {
    const rows =
      key === "pending"
        ? pending
        : STATUS[key]
          ? recent.filter((x) => x.status === Number(key))
          : recent;
    return header + overviewPanel(key, sortItems(rows), true);
  }
  return `${header}
    <section class="panel">
      <div class="panel-header">
        <div class="panel-title">系统</div><button class="btn" id="addSystemBtn">管理系统 →</button>
        <span class="muted" style="font-size:12px">${systems.length} 个系统</span>
      </div>
      <div class="panel-body system-grid-wrap">
        <div class="system-grid">
          ${
            systems
              .map(
                (system) => `
            <button type="button" class="system-card" data-open-system="${escapeHTML(system.id)}" title="${escapeHTML(system.name)}">
              <span class="system-card-name">${escapeHTML(system.name)}</span>
              <span class="system-card-count">${itemCount(system.id)} 条物品记录</span>
            </button>
          `,
              )
              .join("") ||
            `<div class="empty">还没有物品系统<button class="btn" data-empty="addSystemBtn">新建系统</button></div>`
          }
        </div>
      </div>
    </section>
    <div class="detail-grid">
      ${[1, 2, 3].map((id) => `<button class="stat-card" data-stat="${id}">${STATUS[id].name} · ${pending.filter((i) => i.status === id).length}</button>`).join("")}
    </div>
  `;
}

function showOverviewList(key) {
  state.keyword = "";
  state.overviewList = key;
  render();
  const panel = document.querySelector("[data-overview]");
  if (key && panel) panel.scrollIntoView({ block: "start" });
  else document.querySelector(".main").scrollTo(0, 0);
}
function refreshOverview() {
  document.getElementById("overviewBody").innerHTML = renderOverviewBody();
  bindOverviewActions();
}
function bindOverviewActions() {
  bindSortPicker(refreshOverview);
  bindStats(showOverviewList);
  on("backToOverview", "click", () =>
    state.page === "search" ? navigate("home") : showOverviewList(""),
  );
  document.querySelectorAll("[data-more]").forEach((btn) => {
    btn.onclick = () => showOverviewList(btn.dataset.more);
  });
  document.querySelectorAll("[data-open-system]").forEach((el) => {
    el.onclick = () => navigate("system", el.dataset.openSystem);
  });
  document.querySelectorAll("[data-open-item]").forEach((el) => {
    const item = db.items.find((i) => i.id === el.dataset.openItem);
    if (item?.archivedAt) el.onclick = () => archiveDialog([item], true);
    else bindRow(el, el.dataset.openItem);
  });
}
export function bindOverview() {
  on("searchArchives", "change", (event) => {
    state.searchArchives = event.target.checked;
    refreshOverview();
  });
  on("globalSearch", "input", (event) => {
    state.keyword = event.target.value;
    state.overviewList = "";
    refreshOverview();
    queueViewSave();
  });
  bindOverviewActions();
  on("homeAddBtn", "click", () => openItemModal());
  on("addSystemBtn", "click", manageSystems);
}

function manageSystems() {
  const systems = db.systems.slice().sort(compareOrder);
  openModal(
    "管理系统",
    systems
      .map(
        (s, i) => `<div class="order-row" draggable="true" data-index="${i}">
 <span>${escapeHTML(s.name)}</span>
 <button class="btn small" aria-label="上移" ${i === 0 ? "disabled" : ""}>↑</button>
 <button class="btn small" aria-label="下移" ${i === systems.length - 1 ? "disabled" : ""}>↓</button>
 <button class="btn small">编辑</button><button class="btn small danger">删除</button></div>`,
      )
      .join(""),
    '<button class="btn primary" id="newSystem">新建系统</button>',
  );
  on("newSystem", "click", () => openSystemModal());
  let drag;
  function move(from, to) {
    if (from === to || from == null) return;
    const order = systems.map((s) => s.id);
    order.splice(to, 0, ...order.splice(from, 1));
    updateDB((draft) => {
      for (const s of draft.systems) {
        const next = order.indexOf(s.id) + 1;
        if (s.order !== next) {
          s.order = next;
          s.updatedAt = new Date().toISOString();
        }
      }
    });
    render();
    manageSystems();
  }
  document.querySelectorAll(".order-row").forEach((row, i) => {
    const [up, down, edit, del] = row.querySelectorAll("button");
    up.onclick = () => move(i, i - 1);
    down.onclick = () => move(i, i + 1);
    edit.onclick = () => openSystemModal(systems[i].id);
    del.onclick = () => {
      closeModal();
      deleteSystem(systems[i].id);
    };
    row.ondragstart = (e) => {
      drag = i;
      e.dataTransfer.setData("text/plain", String(i));
    };
    row.ondragend = () => {
      drag = null;
    };
    row.ondragover = (e) => e.preventDefault();
    row.ondrop = (e) => {
      e.preventDefault();
      move(drag, i);
    };
  });
}
