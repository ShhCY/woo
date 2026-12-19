import { openModal, closeModal } from "../components/modal.js";
import { db, updateDB } from "../core/database.js";
import { compareOrder } from "../core/model.js";
import { openSystemModal, deleteSystem } from "./systemForm.js";
import { on } from "../utils/dom.js";
import { escapeHTML } from "../utils/format.js";
import { render } from "../view.js";

export function manageSystems() {
  const systems = db.systems.slice().sort(compareOrder);
  openModal(
    "管理系统",
    systems
      .map(
        (s, i) => `<div class="order-row" draggable="true" data-index="${i}">
 <span>${escapeHTML(s.name)}</span>
 <button class="btn small" aria-label="上移" ${i === 0 ? "disabled" : ""}>↑</button>
 <button class="btn small" aria-label="下移" ${i === systems.length - 1 ? "disabled" : ""}>↓</button>
 <button class="btn small">编辑</button><button class="btn small danger">删除</button></div>`,
      )
      .join(""),
    '<button class="btn primary" id="newSystem">新建系统</button>',
  );
  on("newSystem", "click", () => openSystemModal());
  let drag;
  function move(from, to) {
    if (from === to || from == null) return;
    const order = systems.map((s) => s.id);
    order.splice(to, 0, ...order.splice(from, 1));
    updateDB((draft) => {
      for (const s of draft.systems) {
        const next = order.indexOf(s.id) + 1;
        if (s.order !== next) {
          s.order = next;
          s.updatedAt = new Date().toISOString();
        }
      }
    });
    render();
    manageSystems();
  }
  document.querySelectorAll(".order-row").forEach((row, i) => {
    const [up, down, edit, del] = row.querySelectorAll("button");
    up.onclick = () => move(i, i - 1);
    down.onclick = () => move(i, i + 1);
    edit.onclick = () => openSystemModal(systems[i].id);
    del.onclick = () => {
      closeModal();
      deleteSystem(systems[i].id);
    };
    row.ondragstart = (e) => {
      drag = i;
      e.dataTransfer.setData("text/plain", String(i));
    };
    row.ondragend = () => {
      drag = null;
    };
    row.ondragover = (e) => e.preventDefault();
    row.ondrop = (e) => {
      e.preventDefault();
      move(drag, i);
    };
  });
}
