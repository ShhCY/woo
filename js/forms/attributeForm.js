import { ask, reportError } from "../components/feedback.js";
import { categoryOptions } from "../components/categoryTree.js";
import { field, orderField, validOrder } from "../components/fields.js";
import { closeModal, openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { db } from "../core/database.js";
import { compareOrder } from "../core/model.js";
import { getAttribute, getCategory } from "../core/query.js";
import { removeAttribute, saveAttribute } from "../services/attribute.js";
import { escapeHTML } from "../utils/format.js";
import { render } from "../view.js";

export function openAttributeModal(attributeId = null) {
  const attr = attributeId ? getAttribute(attributeId) : null;
  const type = attr?.dataType || "TEXT";
  const scopeSystem = attr?.systemId || "";
  const scopeCategory = attr?.categoryId || "";

  openModal(
    attr ? "编辑自定义属性" : "新建自定义属性",
    `
      <div class="form-grid">
        ${field("属性名称", `<input class="form-control" id="attrName" value="${escapeHTML(attr?.name || "")}">`, true)}
        ${field(
          "数据类型",
          `<select class="form-control" id="attrType">
          ${[
            ["TEXT", "文本"],
            ["NUMBER", "数字"],
            ["DATE", "日期"],
            ["BOOLEAN", "布尔"],
            ["SELECT", "单选"],
            ["MULTI_SELECT", "多选"],
          ]
            .map(([v, n]) => `<option value="${v}" ${type === v ? "selected" : ""}>${n}</option>`)
            .join("")}
        </select>`,
          true,
        )}
        ${orderField("attrSort", attr, db.attributeDefinitions)}
        ${field(
          "适用系统",
          `<select class="form-control" id="attrSystem">
          <option value="">全局</option>
          ${db.systems
            .slice()
            .sort(compareOrder)
            .map(
              (x) =>
                `<option value="${escapeHTML(x.id)}" ${scopeSystem === x.id ? "selected" : ""}>${escapeHTML(x.name)}</option>`,
            )
            .join("")}
        </select>`,
        )}
        ${field(
          "适用分类",
          `<select class="form-control" id="attrCategory">
          <option value="">全部分类</option>
          ${scopeSystem ? categoryOptions(scopeSystem, scopeCategory) : ""}
        </select>`,
          false,
          "选择分类后，该属性适用于该分类及其后代分类。",
        )}
        <div class="form-group full" id="attrOptionsGroup">
          <label class="form-label">枚举选项（单选/多选使用，每行一个）</label>
          <textarea class="form-control" id="attrOptions">${escapeHTML((attr?.options || []).join("\n"))}</textarea>
        </div>
        <div class="form-group full">
          <label class="form-label">描述</label>
          <textarea class="form-control" id="attrDescription">${escapeHTML(attr?.description || "")}</textarea>
        </div>
        <div class="form-group">
          <label class="checkbox-chip"><input type="checkbox" id="attrRequired" ${attr?.required ? "checked" : ""}> 必填属性</label>
        </div>
      </div>
    `,
    `<button class="btn" id="cancelModal">取消</button><button class="btn primary" id="saveAttributeBtn">保存</button>`,
  );

  const systemEl = document.getElementById("attrSystem");
  const categoryEl = document.getElementById("attrCategory");
  const typeEl = document.getElementById("attrType");
  const optionsGroup = document.getElementById("attrOptionsGroup");

  const updateOptionsVisibility = () => {
    optionsGroup.classList.toggle("hidden", !["SELECT", "MULTI_SELECT"].includes(typeEl.value));
  };
  updateOptionsVisibility();
  typeEl.onchange = updateOptionsVisibility;
  systemEl.onchange = () => {
    categoryEl.innerHTML = `<option value="">全部分类</option>${systemEl.value ? categoryOptions(systemEl.value) : ""}`;
  };

  document.getElementById("cancelModal").onclick = closeModal;
  document.getElementById("saveAttributeBtn").onclick = async () => {
    if (!validOrder("attrSort")) return;
    const name = document.getElementById("attrName").value.trim();
    const dataType = typeEl.value;
    const systemId = systemEl.value || null;
    const categoryId = categoryEl.value || null;
    const options = document
      .getElementById("attrOptions")
      .value.split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    if (!name) return reportError("请输入属性名称", "attrName");
    if (categoryId && !systemId) return reportError("选择分类范围时，必须同时指定系统", "attrSystem");
    if (categoryId && getCategory(categoryId)?.systemId !== systemId)
      return reportError("分类必须属于所选系统", "attrCategory");
    if (["SELECT", "MULTI_SELECT"].includes(dataType) && !options.length)
      return reportError("请至少设置一个枚举选项", "attrOptions");
    if (new Set(options).size !== options.length) return reportError("枚举选项不能重复", "attrOptions");

    const data = {
      name,
      dataType,
      systemId,
      categoryId,
      order: document.getElementById("attrSort").valueAsNumber,
      required: document.getElementById("attrRequired").checked,
      description: document.getElementById("attrDescription").value.trim(),
      options,
    };

    if (attr) {
      const used = db.itemAttributes.some((x) => x.attributeId === attr.id);
      if (
        used &&
        attr.dataType !== dataType &&
        !(await ask("该属性已有物品使用，修改数据类型可能导致已有值不兼容，仍要继续吗？", "继续修改", false))
      )
        return;
    }
    saveAttribute(attributeId, data);
    closeModal();
    render();
    showToast("属性已保存");
  };
}
export async function deleteAttribute(attributeId) {
  const attr = getAttribute(attributeId);
  if (!attr || !(await ask(`确定删除属性「${attr.name}」吗？关联的物品属性值也会被删除。`, "删除", true)))
    return;
  removeAttribute(attributeId);
  render();
  showToast("属性已删除");
}
