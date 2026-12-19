import { archiveDialog } from "../forms/recordActions.js";
import { ask } from "./feedback.js";
import { statusHTML } from "./statusPicker.js";
import { tagHTML } from "./tagPicker.js";
import { showToast } from "./toast.js";
import { db } from "../core/database.js";
import { compareOrder } from "../core/model.js";
import { getCategoryPath, getItem } from "../core/query.js";
import { openItemModal } from "../forms/itemForm.js";
import { deleteItem } from "../services/item.js";
import { state } from "../state.js";
import { formatDetailDate } from "../utils/date.js";
import { escapeHTML, formatAttributeValue, isEmptyAttribute } from "../utils/format.js";
import { render } from "../view.js";

let currentDetailItemId = null;

/**
 * 打开物品详情
 */
export function openItemDetail(itemId) {
  const item = db.items.find((x) => x.id === itemId);

  if (!item) {
    console.warn("物品不存在:", itemId);
    return;
  }

  currentDetailItemId = itemId;

  renderItemDetail(item);

  const overlay = document.getElementById("itemDetailOverlay");
  overlay.opener = document.activeElement;
  overlay.classList.add("active");
  overlay.querySelector(".detail-close-btn").focus({ preventScroll: true });

  document.body.style.overflow = "hidden";
}

/**
 * 关闭物品详情
 */
export function closeItemDetail() {
  const overlay = document.getElementById("itemDetailOverlay");

  if (!overlay.classList.contains("active")) return;
  overlay.classList.remove("active");
  overlay.opener?.focus({ preventScroll: true });

  document.body.style.overflow = "";

  currentDetailItemId = null;
}

/**
 * 渲染物品详情
 */
function renderItemDetail(item) {
  const body = document.getElementById("itemDetailBody");

  const system = db.systems.find((x) => x.id === item.systemId);

  const category = db.categories.find((x) => x.id === item.categoryId);

  // 标签
  const itemTagRelations = db.itemTags.filter((x) => x.itemId === item.id);

  const itemTags = itemTagRelations
    .map((relation) => db.tagDefinitions.find((tag) => tag.id === relation.tagId))
    .filter(Boolean);

  const tagsHtml = itemTags.length
    ? `
            <div class="detail-tags">
                ${itemTags.map(tagHTML).join("")}
            </div>
        `
    : `<div class="detail-info-value">暂无标签</div>`;

  // 自定义属性
  const rank = new Map(
    db.attributeDefinitions
      .slice()
      .sort(compareOrder)
      .map((attr, index) => [attr.id, index]),
  );
  const attributeValues = db.itemAttributes
    .filter((x) => x.itemId === item.id)
    .sort((a, b) => rank.get(a.attributeId) - rank.get(b.attributeId));

  const attributesHtml = attributeValues
    .map((value) => {
      const definition = db.attributeDefinitions.find((x) => x.id === value.attributeId);

      if (!definition || isEmptyAttribute(value.value)) {
        return "";
      }

      return `
                <div class="detail-attribute-row">
                    <span class="detail-attribute-name">
                        ${escapeHTML(definition.name)}
                    </span>

                    <span class="detail-attribute-value">
                        ${escapeHTML(formatAttributeValue(definition, value.value))}
                    </span>
                </div>
            `;
    })
    .join("");

  // 基本信息
  body.innerHTML = `
        <div class="detail-item-main">

            <div class="detail-item-icon">
                ${escapeHTML(item.avatar || "📦")}
            </div>

            <div class="detail-item-title">

                <h2 class="detail-item-name"
                    id="detailItemName">
                    ${escapeHTML(item.name)}
                </h2>

                <div class="detail-item-id">
                    物品编号：${escapeHTML(item.id)}
                </div>

            </div>
        </div>

        <div class="detail-section">

            <h3 class="detail-section-title">
                基本信息
            </h3>

            <div class="detail-info-grid">

                ${renderInfoItem("所属系统", system?.name)}

                ${renderInfoItem("所属分类", getCategoryPath(item.categoryId))}

                ${renderInfoItem("数量", "× " + item.quantity)}

                <div class="detail-info-item">
                  <div class="detail-info-label">当前状态</div>
                  <div class="detail-info-value">${statusHTML(item.status)}</div>
                </div>

            </div>
        </div>

        <div class="detail-section">

            <h3 class="detail-section-title">
                标签
            </h3>

            ${tagsHtml}

        </div>

        ${
          attributesHtml
            ? `
            <div class="detail-section">

                <h3 class="detail-section-title">
                    自定义属性
                </h3>

                <div class="detail-attribute-list">
                    ${attributesHtml}
                </div>

            </div>
        `
            : ""
        }

        ${
          item.description
            ? `
            <div class="detail-section">

                <h3 class="detail-section-title">
                    物品说明
                </h3>

                <div class="detail-description">
                    ${escapeHTML(item.description)}
                </div>

            </div>
        `
            : ""
        }

        <div class="detail-time-info">

            <span>
                创建于：${formatDetailDate(item.createdAt)}
            </span>

            <span>
                更新于：${formatDetailDate(item.updatedAt)}
            </span>

        </div>
    `;

  document.getElementById("detailCopyBtn").onclick = () => {
    closeItemDetail();
    openItemModal(null, null, null, item.id);
  };

  // 编辑物品：复用当前项目已有的物品编辑表单。
  document.getElementById("detailArchive").onclick = () => {
    const record = getItem(currentDetailItemId);
    closeItemDetail();
    archiveDialog([record]);
  };
  document.getElementById("detailEditBtn").onclick = () => {
    const id = currentDetailItemId;
    closeItemDetail();
    openItemModal(null, null, id);
  };

  // 删除物品及其关联的标签关系、自定义属性值。
  document.getElementById("detailDeleteBtn").onclick = async () => {
    const id = currentDetailItemId;
    const current = getItem(id);
    if (!current) return closeItemDetail();
    if (!(await ask(`确定删除物品「${current.name}」吗？可在回收站恢复。`, "删除", true))) return;

    deleteItem(id);
    state.selectedItemId = null;

    closeItemDetail();
    render();
    showToast("物品已删除");
  };
}

/**
 * 渲染基本信息项
 */
function renderInfoItem(label, value) {
  return `
        <div class="detail-info-item">

            <div class="detail-info-label">
                ${escapeHTML(label)}
            </div>

            <div class="detail-info-value">
                ${escapeHTML(value === undefined || value === null || value === "" ? "-" : value)}
            </div>

        </div>
    `;
}
document.addEventListener("click", function (event) {
  const overlay = document.getElementById("itemDetailOverlay");

  if (event.target === overlay) {
    closeItemDetail();
  }
});

document.querySelector(".detail-close-btn").onclick = closeItemDetail;
