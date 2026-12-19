import { moreButton, bindMore } from "./itemActions.js";
import { STATUS } from "../config.js";
import { batchBar, bindBatch, pickBox } from "./batch.js";
import { renderItemCard } from "./itemCard.js";
import { bindRow, quickFields } from "./quickEdit.js";
import { statusHTML } from "./statusPicker.js";
import { tagHTML } from "./tagPicker.js";
import { getCategoryPath, getItemTags, getTag } from "../core/query.js";
import { state } from "../state.js";
import { formatDate } from "../utils/date.js";
import { escapeHTML } from "../utils/format.js";

export function renderItemList(items) {
  const chips = [];
  for (const code of state.statuses)
    chips.push(
      `<button class="btn" data-remove-filter="status" data-code="${code}">${STATUS[code].name} ×</button>`,
    );
  for (const id of state.tagIds) {
    const tag = getTag(id);
    if (tag)
      chips.push(
        `<button class="btn" data-remove-filter="tag" data-tag="${escapeHTML(id)}">${tagHTML(tag)} ×</button>`,
      );
  }
  const resultBar = state.selection
    ? batchBar(items)
    : `<div class="inventory-results">
    <span>${items.length} 条物品</span>${chips.join("")}
    ${chips.length ? '<button class="btn" data-remove-filter="all">清除</button>' : ""}
    </div>`;
  return resultBar + renderItemRows(items);
}
function renderItemRows(items) {
  if (!items.length) {
    const filtered =
      state.keyword ||
      state.statuses.length ||
      state.categoryId ||
      state.tagIds.length;
    return filtered
      ? '<div class="empty">未找到符合条件的物品<button class="btn" data-empty="clearFiltersBtn">清除筛选</button></div>'
      : '<div class="empty">暂无物品<button class="btn" data-empty="addItemBtn">新增物品</button></div>';
  }

  if (state.view === "card") {
    return `<div class="item-cards">
${items.map(renderItemCard).join("")}
    </div>`;
  }

  return `
    <div class="item-table-scroll" tabindex="0" role="region" aria-label="物品列表，可横向滚动">
      <table class="item-table">
        <thead><tr>
          <th>物品</th><th>状态</th><th>分类</th><th>数量</th><th>标签</th><th>更新时间</th><th>操作</th>
        </tr></thead>
        <tbody>
          ${items
            .map(
              (item) => `
            <tr class="item-row" data-select-item="${escapeHTML(item.id)}">
              <td>
                <div class="item-name-cell">
                  ${pickBox(item)}
                  <div class="item-avatar emoji-avatar">${escapeHTML(item.avatar || "📦")}</div>
                  <div><div class="item-name" title="${escapeHTML(item.name)}">${escapeHTML(item.name)}</div></div>
                </div>
              </td>
              <td>${state.selection ? statusHTML(item.status) || "—" : quickFields(item, "status")}</td>
              <td class="muted"><span class="path-tail" title="${escapeHTML(getCategoryPath(item.categoryId))}"><bdi>${escapeHTML(getCategoryPath(item.categoryId) || "未分类")}</bdi></span></td>
              <td>${state.selection ? "× " + escapeHTML(item.quantity) : quickFields(item, "quantity")}</td>
              <td>${visibleTags(getItemTags(item.id))}</td>
              <td class="muted">${formatDate(item.updatedAt)}</td><td>${moreButton()}</td>
            </tr>
          `,
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}
export function bindItemSelectionEvents() {
  bindBatch();
  document.querySelectorAll("[data-select-item]").forEach((el) => {
    bindRow(el, el.dataset.selectItem);
    bindMore(el, el.dataset.selectItem);
  });
}

function visibleTags(tags) {
  return (
    tags.slice(0, 3).map(tagHTML).join("") +
    (tags.length > 3 ? " +" + (tags.length - 3) : "")
  );
}
