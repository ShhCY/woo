import { reportError } from "./feedback.js";
import { applyItems, updateSelection } from "./batch.js";
import { openItemDetail } from "./itemDetail.js";
import { closeModal, openModal } from "./modal.js";
import { statusHTML, statusPopup } from "./statusPicker.js";
import { STATUS } from "../config.js";
import { getItem } from "../core/query.js";
import { state } from "../state.js";
import { escapeHTML } from "../utils/format.js";

export function quickFields(item, field) {
  if (field === "quantity") {
    return `<button type="button" class="quick" data-quantity aria-label="修改数量，当前 ${escapeHTML(item.quantity)}">× ${escapeHTML(item.quantity)}</button>`;
  }
  return `<button type="button" class="quick quick-status" aria-haspopup="menu" aria-expanded="false"
    aria-label="修改状态，当前${STATUS[item.status]?.name}">${statusHTML(item.status)}</button>`;
}

export function bindRow(el, id) {
  const check = el.querySelector("[data-pick]");
  if (!check && !el.querySelector(".recent-main")) {
    el.tabIndex = 0;
    el.onkeydown = (event) => {
      if (event.target === el && ["Enter", " "].includes(event.key)) {
        event.preventDefault();
        el.click();
      }
    };
  }
  el.onclick = (event) => {
    if (check) {
      if (event.target !== check) check.checked = !check.checked;
      if (check.checked) state.selection.add(id);
      else state.selection.delete(id);
      updateSelection();
    } else if (event.target.closest("[data-quantity]")) {
      openQuantity(getItem(id));
    } else if (!event.target.closest(".quick-status")) openItemDetail(id);
  };
  const status = el.querySelector(".quick-status");
  if (status)
    status.onclick = () =>
      statusPopup(status, getItem(id).status, (value) => applyItems([getItem(id)], "status", value));
}

function openQuantity(item) {
  openModal(
    "修改数量",
    `<p>${escapeHTML(item.name)}</p>
    <div class="stepper"><button class="btn" id="minusQty" aria-label="减少">−</button>
    <input class="form-control" aria-label="数量" id="qty" type="number" min="1" step="1" value="${escapeHTML(item.quantity)}">
    <button class="btn" id="plusQty" aria-label="增加">＋</button></div>`,
    '<button class="btn" id="cancelQty">取消</button><button class="btn primary" id="saveQty">确定</button>',
  );
  const input = document.getElementById("qty");
  document.getElementById("minusQty").onclick = () => input.stepDown();
  document.getElementById("plusQty").onclick = () => input.stepUp();
  document.getElementById("cancelQty").onclick = closeModal;
  document.getElementById("saveQty").onclick = () => {
    const n = input.valueAsNumber;
    if (!Number.isSafeInteger(n) || n < 1) return reportError("数量必须为正整数", "qty");
    applyItems([item], "quantity", n);
  };
  input.onkeydown = (e) => {
    if (e.key === "Enter") document.getElementById("saveQty").click();
  };
  input.focus();
}
