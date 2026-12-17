import { renderPageHeader } from "../components/pageHeader.js";
import { db } from "../core/database.js";
import { deleteTag, openTagModal } from "../forms/tagForm.js";
import { on } from "../utils/dom.js";
import { escapeHTML } from "../utils/format.js";

export function renderTagsPage() {
  return `
    ${renderPageHeader("标签管理", `<button class="btn primary" id="addTagBtn">新建标签</button>`)}
    <section class="panel">
      <div class="panel-header"><div class="panel-title">全部标签（${db.tagDefinitions.length}）</div></div>
      <div class="panel-body management-list">
        ${
          db.tagDefinitions
            .map(
              (tag) => `
          <div class="management-row">
            <div class="item-avatar" style="background:${escapeHTML(tag.color)}20;color:${escapeHTML(tag.color)}"><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
<use href="./assets/images/tag.svg#art"/>
</svg></div>
            <div class="management-main">
              <div class="management-title">${escapeHTML(tag.name)}</div>
              <div class="management-description">关联 ${db.itemTags.filter((x) => x.tagId === tag.id).length} 条物品记录</div>
            </div>
            <div class="row-actions">
              <button class="btn small" data-edit-tag="${tag.id}">编辑</button>
              <button class="btn small danger" data-delete-tag="${tag.id}">删除</button>
            </div>
          </div>
        `,
            )
            .join("") ||
          `<div class="empty">暂无标签<button class="btn" data-empty="addTagBtn">新建标签</button></div>`
        }
      </div>
    </section>
  `;
}
export function bindTagsPage() {
  on("addTagBtn", "click", () => openTagModal());
  document.querySelectorAll("[data-edit-tag]").forEach((el) => {
    el.onclick = () => openTagModal(el.dataset.editTag);
  });
  document.querySelectorAll("[data-delete-tag]").forEach((el) => {
    el.onclick = () => deleteTag(el.dataset.deleteTag);
  });
}
