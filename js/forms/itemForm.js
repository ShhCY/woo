import { reportError } from "../components/feedback.js";
import { categoryOptions } from "../components/categoryTree.js";
import { field } from "../components/fields.js";
import { closeModal, openModal } from "../components/modal.js";
import { statusHTML, statusPopup } from "../components/statusPicker.js";
import { tagChoices } from "../components/tagPicker.js";
import { showToast } from "../components/toast.js";
import { db } from "../core/database.js";
import { compareOrder } from "../core/model.js";
import {
  getApplicableAttributes,
  getCategory,
  getCategoryPath,
  getItem,
  getItemAttributes,
  getItemTags,
} from "../core/query.js";
import { validateAttributeValue } from "../core/validation.js";
import { collectAttributeInputs, renderAttributeInputs } from "./attributeInputs.js";
import { openTagModal } from "./tagForm.js";
import { rememberPage, restorePage } from "../router.js";
import { attributeSignature, findDuplicates, saveItem } from "../services/item.js";
import { state } from "../state.js";
import { escapeHTML, normalizeAvatarCharacter } from "../utils/format.js";
import { render } from "../view.js";

export function openItemModal(
  defaultSystemId = null,
  defaultCategoryId = null,
  itemId = null,
  copyId = null,
) {
  const item = getItem(itemId || copyId);
  const initialSystemId = item?.systemId || defaultSystemId || "";
  const initialCategoryId = item?.categoryId || defaultCategoryId || "";
  const selectedTags = item ? getItemTags(item.id).map((x) => x.id) : [];
  const initialValues = {};
  if (item) {
    getItemAttributes(item.id).forEach((x) => (initialValues[x.attributeId] = x.value));
  }

  const systemSelect = `
    <select class="form-control" id="itemSystem">
      <option value="">请选择系统</option>
      ${db.systems
        .slice()
        .sort(compareOrder)
        .map(
          (x) =>
            `<option value="${escapeHTML(x.id)}" ${x.id === initialSystemId ? "selected" : ""}>${escapeHTML(x.name)}</option>`,
        )
        .join("")}
    </select>`;
  const categorySelect = `
    <select class="form-control" id="itemCategory">
      <option value="">请选择分类</option>
      ${initialSystemId ? categoryOptions(initialSystemId, initialCategoryId) : ""}
    </select>`;

  openModal(
    copyId ? "复制新增" : item ? "编辑物品" : "新增物品",
    `
      <form id="itemForm">
        <div class="form-section">
          <div class="form-section-title">基本信息</div>
          <div class="form-grid">
            ${field("物品名称", `<input class="form-control" id="itemName" value="${escapeHTML(item?.name || "")}" placeholder="请输入物品名称"><div id="duplicates" aria-live="polite"></div>`, true)}
            ${field("物品头像", `<input class="form-control" id="itemAvatar" maxlength="32" value="${escapeHTML(item?.avatar || "📦")}" placeholder="例如 📦、💻、🎧">`, false, "仅支持单个字符或 Emoji。")}
            ${field("所属系统", systemSelect, true)}
            ${field("所属分类", categorySelect, true)}
            ${field("数量", `<input class="form-control" id="itemQuantity" type="number" min="1" step="1" value="${copyId ? 1 : (item?.quantity ?? 1)}">`, true)}
            ${field(
              "状态",
              `<input type="hidden" id="itemStatus" value="${Number(item?.status ?? 0)}">
              <button type="button" class="form-control" aria-haspopup="menu" aria-expanded="false" id="itemStatusButton">${statusHTML(item?.status ?? 0)}</button>`,
            )}
          </div>
        </div>
        <div class="form-section">
          <div class="form-section-title">标签</div>
          <div class="checkbox-list" id="itemTagList">
            ${tagChoices("itemTag", selectedTags)}
          </div>
          <button type="button" class="btn small" id="createTagFromItem" style="margin-top:10px">新建标签</button>
        </div>
        <div class="form-section">
          <div class="form-section-title">自定义属性</div>
          <div id="dynamicAttributes">
            ${renderAttributeInputs(initialSystemId, initialCategoryId, initialValues)}
          </div>
        </div>
        <div class="form-section">
          <div class="form-section-title">说明</div>
          <textarea class="form-control" id="itemDescription" placeholder="补充物品相关说明">${escapeHTML(item?.description || "")}</textarea>
        </div>
      </form>
    `,
    `<button class="btn" id="cancelModal">取消</button><button class="btn primary" id="saveItemBtn">保存</button>`,
    true,
  );

  const statusInput = document.getElementById("itemStatus");
  const statusButton = document.getElementById("itemStatusButton");
  statusButton.onclick = () =>
    statusPopup(statusButton, statusInput.value, (value) => {
      statusInput.value = value;
      statusButton.innerHTML = statusHTML(value);
    });
  const avatarEl = document.getElementById("itemAvatar");
  // 允许正常输入/粘贴/输入法组合；离开输入框时再截取首个字符，保存时也会再次规范化。
  avatarEl.addEventListener("blur", () => {
    avatarEl.value = normalizeAvatarCharacter(avatarEl.value);
  });

  const systemEl = document.getElementById("itemSystem");
  const categoryEl = document.getElementById("itemCategory");

  const form = document.getElementById("itemForm");
  function checkDuplicates() {
    const note = document.getElementById("duplicates");
    const matches = findDuplicates(systemEl.value, itemId, form.querySelector("#itemName").value);
    if (!matches.length) {
      note.replaceChildren();
      return;
    }
    const current = attributeSignature(collectAttributeInputs());
    let identical = false;
    note.innerHTML = `当前系统已有 ${matches.length} 条同名记录。可继续保存。
      <details><summary>查看已有物品</summary>${matches
        .map((other) => {
          const attrs = getItemAttributes(other.id);
          const same =
            attributeSignature(Object.fromEntries(attrs.map((a) => [a.attributeId, a.value]))) === current;
          if (same) identical = true;
          return `<p>${escapeHTML(other.name)} · ${escapeHTML(getCategoryPath(other.categoryId))} × ${escapeHTML(other.quantity)}
          ${same ? "（属性相同）" : ""}<br>${attrs.map((a) => escapeHTML(String(a.value))).join(" · ")}</p>`;
        })
        .join("")}</details>`;
    if (identical) note.insertAdjacentText("afterbegin", "已有同名且属性相同的物品，可直接增加原物品数量。");
  }
  form.addEventListener("input", (e) => {
    if (e.target.matches("#itemName,.attr-input")) checkDuplicates();
  });
  form.addEventListener("change", (e) => {
    if (e.target.matches("#itemSystem,#itemCategory")) checkDuplicates();
  });
  checkDuplicates();

  systemEl.onchange = () => {
    const oldValues = collectAttributeInputs();
    const oldCategory = categoryEl.value;
    categoryEl.innerHTML = `<option value="">请选择分类</option>${categoryOptions(systemEl.value)}`;
    const nextAttrs = getApplicableAttributes(systemEl.value, "");
    const retained = {};
    nextAttrs.forEach((a) => {
      if (Object.prototype.hasOwnProperty.call(oldValues, a.id)) retained[a.id] = oldValues[a.id];
    });
    document.getElementById("dynamicAttributes").innerHTML = renderAttributeInputs(
      systemEl.value,
      "",
      retained,
    );
    if (oldCategory && !getCategory(oldCategory)) categoryEl.value = "";
  };

  categoryEl.onchange = () => {
    const oldValues = collectAttributeInputs();
    const nextAttrs = getApplicableAttributes(systemEl.value, categoryEl.value);
    const retained = {};
    nextAttrs.forEach((a) => {
      if (Object.prototype.hasOwnProperty.call(oldValues, a.id)) retained[a.id] = oldValues[a.id];
    });
    document.getElementById("dynamicAttributes").innerHTML = renderAttributeInputs(
      systemEl.value,
      categoryEl.value,
      retained,
    );
  };

  document.getElementById("createTagFromItem").onclick = () => {
    openTagModal(null, () => {
      const current = [...document.querySelectorAll('input[name="itemTag"]:checked')].map((x) => x.value);
      const tagContainer = document.getElementById("itemTagList");
      tagContainer.innerHTML = tagChoices("itemTag", current);
    });
  };

  document.getElementById("cancelModal").onclick = closeModal;
  document.getElementById("saveItemBtn").onclick = () => {
    const name = document.getElementById("itemName").value.trim();
    const systemId = systemEl.value;
    const categoryId = categoryEl.value;
    const quantity = Number(document.getElementById("itemQuantity").value);
    const status = Number(document.getElementById("itemStatus").value);
    if (!name) return reportError("请输入物品名称", "itemName");
    if (!systemId) return reportError("请选择所属系统", "itemSystem");
    if (!categoryId) return reportError("请选择所属分类", "itemCategory");
    if (!Number.isInteger(quantity) || quantity < 1)
      return reportError("数量必须为大于 0 的整数", "itemQuantity");

    const attributes = getApplicableAttributes(systemId, categoryId);
    const values = collectAttributeInputs();
    for (const attr of attributes) {
      const value = values[attr.id];
      if (attr.required && (value === "" || value === undefined || value === null)) {
        return reportError(
          `请填写必填属性：${attr.name}`,
          document.querySelector(`[data-attr="${CSS.escape(attr.id)}"]`),
        );
      }
      if (value !== "" && value !== undefined && value !== null) {
        const error = validateAttributeValue(attr, value);
        if (error)
          return reportError(
            `${attr.name}：${error}`,
            document.querySelector(`[data-attr="${CSS.escape(attr.id)}"]`),
          );
      }
    }

    const data = {
      name,
      avatar: normalizeAvatarCharacter(document.getElementById("itemAvatar").value),
      systemId,
      categoryId,
      quantity,
      status,
      description: document.getElementById("itemDescription").value.trim(),
    };

    const tagIds = Array.from(
      document.querySelectorAll('input[name="itemTag"]:checked'),
      (input) => input.value,
    );
    const savedItem = saveItem(itemId, data, tagIds, values);
    closeModal();
    if (state.page !== "system" || state.systemId !== savedItem.systemId) {
      rememberPage();
      restorePage("system", savedItem.systemId);
      state.keyword = "";
      state.categoryId = null;
      state.statuses = [];
      state.tagIds = [];
      document.querySelector(".main").scrollTo(0, 0);
    }
    state.selectedItemId = savedItem.id;
    render();
    showToast(itemId ? "物品已更新" : "物品已新增");
  };
}
