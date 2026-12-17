import { escapeHTML } from "../utils/format.js";

export function showToast(message) {
  const root = document.getElementById("toastRoot");
  root.innerHTML = `<div class="toast">${escapeHTML(message)}</div>`;
  const toast = root.firstElementChild;
  setTimeout(() => toast.remove(), 2200);
}
