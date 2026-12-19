import { pickBox } from "./batch.js";
import { quickFields } from "./quickEdit.js";
import { statusHTML } from "./statusPicker.js";
import { moreButton } from "./itemActions.js";
import { tagHTML } from "./tagPicker.js";
import { getItemTags, getCategoryPath } from "../core/query.js";
import { state } from "../state.js";
import { escapeHTML } from "../utils/format.js";

export function renderItemCard(item) {
  const tags = getItemTags(item.id);
  const path = escapeHTML(getCategoryPath(item.categoryId) || "未分类");
  return `
        <div class="item-card" data-select-item="${escapeHTML(item.id)}">
          <div class="item-card-top">
            ${pickBox(item)}
            <div class="item-avatar emoji-avatar">${escapeHTML(item.avatar || "📦")}</div>
            ${state.selection ? statusHTML(item.status) : quickFields(item, "status")}
            ${moreButton()}
          </div>
          <div class="item-card-bottom"><div class="item-card-name" title="${escapeHTML(item.name)}">${escapeHTML(item.name)}</div>
          ${state.selection ? "× " + escapeHTML(item.quantity) : quickFields(item, "quantity")}</div>
          <span class="item-card-meta" title="${path}"><bdi>${path}</bdi></span>
          ${tags.length ? `<div class="card-tags">${tags.slice(0, 2).map(tagHTML).join("")}${tags.length > 2 ? " +" + (tags.length - 2) : ""}</div>` : ""}
        </div>`;
}
