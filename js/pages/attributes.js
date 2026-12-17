import { renderPageHeader } from "../components/pageHeader.js";
import { db } from "../core/database.js";
import { compareOrder } from "../core/model.js";
import { getCategoryPath, getSystem } from "../core/query.js";
import { deleteAttribute, openAttributeModal } from "../forms/attributeForm.js";
import { on } from "../utils/dom.js";
import { escapeHTML } from "../utils/format.js";

export function renderAttributesPage() {
  const typeNames = {
    TEXT: "文本",
    NUMBER: "数字",
    DATE: "日期",
    BOOLEAN: "布尔",
    SELECT: "单选",
    MULTI_SELECT: "多选",
  };
  return `
    ${renderPageHeader("属性管理", `<button class="btn primary" id="addAttributeBtn">新建属性</button>`)}
    <section class="panel">
      <div class="panel-header"><div class="panel-title">属性定义（${db.attributeDefinitions.length}）</div></div>
      <div class="panel-body management-list">
        ${
          db.attributeDefinitions
            .slice()
            .sort(compareOrder)
            .map((attr) => {
              const scope = attr.categoryId
                ? `分类：${getCategoryPath(attr.categoryId)}`
                : attr.systemId
                  ? `系统：${getSystem(attr.systemId)?.name || "未知"}`
                  : "全局属性";
              return `
            <div class="management-row">
              <div class="item-avatar" style="color:#465fea;background:#eef1ff"><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
<use href="./assets/images/attribute.svg#art"/>
</svg></div>
              <div class="management-main">
                <div class="management-title">${escapeHTML(attr.name)} ${attr.required ? '<span class="status status-1">必填</span>' : ""}</div>
                <div class="management-description">${typeNames[attr.dataType] || attr.dataType} · ${escapeHTML(scope)}</div>
              </div>
              <div class="row-actions">
                <button class="btn small" data-edit-attribute="${attr.id}">编辑</button>
                <button class="btn small danger" data-delete-attribute="${attr.id}">删除</button>
              </div>
            </div>
          `;
            })
            .join("") ||
          `<div class="empty">暂无自定义属性<button class="btn" data-empty="addAttributeBtn">新建属性</button></div>`
        }
      </div>
    </section>
  `;
}
export function bindAttributesPage() {
  on("addAttributeBtn", "click", () => openAttributeModal());
  document.querySelectorAll("[data-edit-attribute]").forEach((el) => {
    el.onclick = () => openAttributeModal(el.dataset.editAttribute);
  });
  document.querySelectorAll("[data-delete-attribute]").forEach((el) => {
    el.onclick = () => deleteAttribute(el.dataset.deleteAttribute);
  });
}
