import { reportError } from "./feedback.js";
import { nextOrder, orderOf } from "../core/model.js";

export function field(label, control, required = false, hint = "") {
  return `
    <div class="form-group">
      <label class="form-label">${label}${required ? ' <span class="required">*</span>' : ""}</label>
      ${control}
      ${hint ? `<div class="form-hint">${hint}</div>` : ""}
    </div>
  `;
}
export function orderField(id, row, rows) {
  return field(
    "排序（数值小的在前）",
    `<input class="form-control" id="${id}" type="number" step="1" required value="${row ? orderOf(row) : nextOrder(rows)}">`,
  );
}
export function validOrder(id) {
  const input = document.getElementById(id);
  if (Number.isSafeInteger(input.valueAsNumber)) return true;
  input.focus();
  reportError("排序值需要填写整数", input);
  return false;
}
