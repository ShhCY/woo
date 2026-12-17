import { getApplicableAttributes } from "../core/query.js";
import { escapeHTML } from "../utils/format.js";

export function renderAttributeInputs(systemId, categoryId, values = {}) {
  if (!systemId) return `<div class="muted">请先选择所属系统</div>`;
  const attrs = getApplicableAttributes(systemId, categoryId);
  if (!attrs.length) return `<div class="muted">当前系统和分类没有适用的自定义属性</div>`;

  return `<div class="form-grid">
    ${attrs
      .map((attr) => {
        const value = values[attr.id] ?? "";
        const requiredMark = attr.required ? ' <span class="required">*</span>' : "";
        let control = "";
        if (attr.dataType === "TEXT") {
          control = `<input class="form-control attr-input" data-attr="${escapeHTML(attr.id)}" value="${escapeHTML(value)}">`;
        } else if (attr.dataType === "NUMBER") {
          control = `<input class="form-control attr-input" data-attr="${escapeHTML(attr.id)}" type="number" value="${escapeHTML(value)}">`;
        } else if (attr.dataType === "DATE") {
          control = `<input class="form-control attr-input" data-attr="${escapeHTML(attr.id)}" type="date" value="${escapeHTML(value)}">`;
        } else if (attr.dataType === "BOOLEAN") {
          control = `<select class="form-control attr-input" data-attr="${escapeHTML(attr.id)}">
          <option value="">请选择</option>
          <option value="true" ${String(value) === "true" ? "selected" : ""}>是</option>
          <option value="false" ${String(value) === "false" ? "selected" : ""}>否</option>
        </select>`;
        } else if (attr.dataType === "SELECT") {
          control = `<select class="form-control attr-input" data-attr="${escapeHTML(attr.id)}">
          <option value="">请选择</option>
          ${(attr.options || []).map((x) => `<option value="${escapeHTML(x)}" ${value === x ? "selected" : ""}>${escapeHTML(x)}</option>`).join("")}
        </select>`;
        } else if (attr.dataType === "MULTI_SELECT") {
          const selected = Array.isArray(value) ? value : value ? String(value).split(",") : [];
          control = `<select multiple class="form-control attr-input" data-attr="${escapeHTML(attr.id)}" style="height:90px">
          ${(attr.options || []).map((x) => `<option value="${escapeHTML(x)}" ${selected.includes(x) ? "selected" : ""}>${escapeHTML(x)}</option>`).join("")}
        </select>`;
        }
        return `
        <div class="form-group">
          <label class="form-label">${escapeHTML(attr.name)}${requiredMark}</label>
          ${control}
          ${attr.description ? `<div class="form-hint">${escapeHTML(attr.description)}</div>` : ""}
        </div>
      `;
      })
      .join("")}
  </div>`;
}

export function collectAttributeInputs() {
  const result = {};
  document.querySelectorAll(".attr-input").forEach((el) => {
    result[el.dataset.attr] = el.multiple ? [...el.selectedOptions].map((x) => x.value) : el.value;
  });
  return result;
}
