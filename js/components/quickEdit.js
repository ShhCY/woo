import { reportError } from "./feedback.js";
import { applyItems } from "./batch.js";
import { closeModal, openModal } from "./modal.js";
import { escapeHTML } from "../utils/format.js";

export function openQuantity(item) {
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
    if (!Number.isSafeInteger(n) || n < 1)
      return reportError("数量必须为正整数", "qty");
    applyItems([item], "quantity", n);
  };
  input.onkeydown = (e) => {
    if (e.key === "Enter") document.getElementById("saveQty").click();
  };
  input.focus();
}
