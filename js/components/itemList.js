import { batchBar, bindBatch, pickBox } from "./batch.js";
import { renderItemCard } from "./itemCard.js";
import { bindRow, quickFields } from "./quickEdit.js";
import { statusHTML } from "./statusPicker.js";
import { tagHTML } from "./tagPicker.js";
import { getCategoryPath, getItemTags } from "../core/query.js";
import { state } from "../state.js";
import { formatDate } from "../utils/date.js";
import { escapeHTML } from "../utils/format.js";

export function renderItemList(items) {
  return batchBar(items) + renderItemRows(items);
}
function renderItemRows(items) {
  if (!items.length) return `<div class="empty">没有找到符合条件的物品</div>`;

  if (state.view === "card") {
    return `<div class="item-cards">
${items.map(renderItemCard).join("")}
    </div>`;
  }

  return `
    <div style="overflow-x:auto">
      <table class="item-table">
        <thead><tr>
          <th>物品</th><th>状态</th><th>分类</th><th>数量</th><th>标签</th><th>更新时间</th>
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
                  <div><div class="item-name">${escapeHTML(item.name)}</div></div>
                </div>
              </td>
              <td>${state.selection ? statusHTML(item.status) || "—" : quickFields(item, "status")}</td>
              <td class="muted">${escapeHTML(getCategoryPath(item.categoryId) || "未分类")}</td>
              <td>${state.selection ? "× " + escapeHTML(item.quantity) : quickFields(item, "quantity")}</td>
              <td>${getItemTags(item.id).slice(0, 3).map(tagHTML).join("")}</td>
              <td class="muted">${formatDate(item.updatedAt)}</td>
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
  });
}
