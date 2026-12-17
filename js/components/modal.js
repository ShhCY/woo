import { ask } from "./feedback.js";
import { bindScopePickers } from "./systemPicker.js";

export function openModal(title, body, footer, wide = false) {
  const root = document.getElementById("modalRoot");
  root.innerHTML = `
    <div class="modal-backdrop" id="modalBackdrop">
      <div role="dialog" aria-modal="true" aria-labelledby="modalHeading" class="modal ${wide ? "wide" : ""}">
        <div class="modal-header">
          <div class="modal-title" id="modalHeading">${title}</div>
          <button class="icon-btn" aria-label="关闭" id="modalCloseBtn"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>
        </div>
        <div class="modal-body">${body}</div>
        <div class="modal-footer">${footer}</div>
      </div>
    </div>
  `;
  bindScopePickers(root);
  bindDialog(root.firstElementChild);
  document.getElementById("modalCloseBtn").onclick = closeModal;
  document.getElementById("modalBackdrop").addEventListener("click", (event) => {
    if (event.target.id === "modalBackdrop") document.getElementById("modalCloseBtn").click();
  });
}
export function closeModal() {
  const panel = document.getElementById("modalBackdrop");
  panel?.remove();
  panel?.restoreFocus();
}

// 比较当前值与初始化完成后的快照，同时覆盖程序修改的状态、数量和自定义属性。
function snapshot(panel) {
  return JSON.stringify(
    [...panel.querySelectorAll("input,select,textarea")].map((el) =>
      el.multiple
        ? [...el.selectedOptions].map((option) => option.value)
        : el.type === "checkbox" || el.type === "radio"
          ? el.checked
          : el.value,
    ),
  );
}

function bindDialog(panel) {
  const opener = document.activeElement;
  panel.restoreFocus = () => opener?.focus({ preventScroll: true });
  panel.querySelectorAll(".form-label").forEach((label) => {
    const control = label.parentElement.querySelector(
      "button.form-control,input:not([type=hidden]),select:not([hidden]),textarea",
    );
    if (control?.id) label.htmlFor = control.id;
  });
  const save = panel.querySelector(".modal-footer .primary");
  let initial;
  queueMicrotask(() => {
    initial = snapshot(panel);
    if (!panel.contains(document.activeElement))
      panel.querySelector("#modalCloseBtn").focus({ preventScroll: true });
  });
  panel.addEventListener("submit", (e) => e.preventDefault());
  panel.addEventListener("keydown", (e) => {
    if (
      e.key === "Enter" &&
      !e.isComposing &&
      e.target.matches("input:not([type=checkbox],[type=radio],#qty)") &&
      save?.id.startsWith("save")
    ) {
      e.preventDefault();
      save.click();
    }
  });
  panel.addEventListener(
    "click",
    async (e) => {
      const close = e.target.closest("#modalCloseBtn,#cancelModal,#cancelQty,#cancelBatch");
      if (!close && e.target !== panel) return;
      if (!save || initial === snapshot(panel)) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (await ask("当前修改尚未保存，确定放弃吗？", "放弃修改", true)) {
        initial = snapshot(panel);
        panel.querySelector("#modalCloseBtn").click();
      }
    },
    true,
  );
}
