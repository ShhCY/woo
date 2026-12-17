import { bindScopePickers } from "./systemPicker.js";

export function openModal(title, body, footer, wide = false) {
  const root = document.getElementById("modalRoot");
  root.innerHTML = `
    <div class="modal-backdrop" id="modalBackdrop">
      <div class="modal ${wide ? "wide" : ""}">
        <div class="modal-header">
          <div class="modal-title">${title}</div>
          <button class="icon-btn" id="modalCloseBtn">×</button>
        </div>
        <div class="modal-body">${body}</div>
        <div class="modal-footer">${footer}</div>
      </div>
    </div>
  `;
  bindScopePickers(root);
  document.getElementById("modalCloseBtn").onclick = closeModal;
  document.getElementById("modalBackdrop").addEventListener("click", (event) => {
    if (event.target.id === "modalBackdrop") closeModal();
  });
}
export function closeModal() {
  document.getElementById("modalRoot").innerHTML = "";
}
