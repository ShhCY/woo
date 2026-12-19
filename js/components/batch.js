import { getItemTags } from "../core/query.js";
import { archiveDialog } from "../pages/records.js";
import { ask, reportError } from "./feedback.js";
import { bindCategoryPicker, categoryRows } from "./categoryTree.js";
import { popup } from "./menu.js";
import { closeModal, openModal } from "./modal.js";
import { statusChoices, statusHTML } from "./statusPicker.js";
import { tagChoices } from "./tagPicker.js";
import { showToast } from "./toast.js";
import { db } from "../core/database.js";
import { compareOrder } from "../core/model.js";
import { applyBatch } from "../services/batch.js";
import { getFilteredItems } from "../services/search.js";
import { state } from "../state.js";
import { escapeHTML } from "../utils/format.js";
import { refreshSystemPage, render } from "../view.js";

export function batchBar(items) {
  if (!state.selection) return "";
  state.selection = new Set(
    items.filter((i) => state.selection.has(i.id)).map((i) => i.id),
  );
  return `<div class="batch-bar">
    <label><input type="checkbox" id="pickAll"> 全选</label>
    <span id="pickedCount" aria-live="polite"></span>
    ${Object.entries(batchActions)
      .map(
        ([key, name]) =>
          `<button class="btn small" data-batch="${key}">${name}</button>`,
      )
      .join("")}
    <button class="btn small primary" id="applyBatch" aria-haspopup="menu" aria-expanded="false">更多</button>
    <button class="btn small" id="exitBatch">退出</button></div>`;
}
export function pickBox(item) {
  return state.selection
    ? `<input type="checkbox" data-pick aria-label="选择${escapeHTML(item.name)}" ${state.selection.has(item.id) ? "checked" : ""}>`
    : `<input type="checkbox" data-start aria-label="选择${escapeHTML(item.name)}">`;
}
export function updateSelection() {
  const all = document.getElementById("pickAll");
  const count = state.selection.size;
  document
    .querySelectorAll("[data-batch]")
    .forEach((b) => (b.disabled = !count));
  const total = document.querySelectorAll("[data-pick]").length;
  all.disabled = !total;
  all.checked = count > 0 && count === total;
  all.indeterminate = count > 0 && count < total;
  document.getElementById("pickedCount").textContent = "已选 " + count + " 项";
  document.getElementById("applyBatch").disabled = !count;
}
export function bindBatch() {
  const toggle =
    document.getElementById("toggleBatch") ||
    document.getElementById("exitBatch");
  if (!toggle) {
    document.querySelectorAll("[data-start]").forEach(
      (box) =>
        (box.onclick = (e) => {
          e.stopPropagation();
          state.selection = new Set([
            box.closest("[data-select-item]").dataset.selectItem,
          ]);
          refreshSystemPage();
        }),
    );
    return;
  }
  toggle.onclick = () => {
    state.selection = state.selection ? null : new Set();
    refreshSystemPage();
  };
  if (!state.selection) return;
  document.getElementById("exitBatch").onclick = toggle.onclick;
  document.getElementById("pickAll").onchange = (e) => {
    state.selection.clear();
    document.querySelectorAll("[data-pick]").forEach((box) => {
      box.checked = e.target.checked;
      if (box.checked)
        state.selection.add(
          box.closest("[data-select-item]").dataset.selectItem,
        );
    });
    updateSelection();
  };
  document.getElementById("applyBatch").onclick = openBatch;
  document
    .querySelectorAll("[data-batch]")
    .forEach((b) => (b.onclick = openBatch));
  updateSelection();
}
const batchActions = {
  archive: "归档物品",
  status: "修改状态",
  categoryId: "移动分类",
  add: "添加标签",
  remove: "移除标签",
  delete: "删除物品",
};
function openBatch(event) {
  const items = getFilteredItems(state.systemId).filter((i) =>
    state.selection.has(i.id),
  );
  if (!items.length) return;
  const key = event.currentTarget.dataset.batch;
  if (key)
    return key === "archive" ? archiveDialog(items) : batchDialog(items, key);
  popup(
    event.currentTarget,
    [{ entries: Object.entries(batchActions).slice(3) }],
    (op) => (op === "archive" ? archiveDialog(items) : batchDialog(items, op)),
  );
}
function batchDialog(items, op) {
  let content;
  if (op === "status")
    content = statusChoices
      .map(
        ([id]) =>
          `<label class="tag-filter-option"><input type="radio" name="target" value="${id}">${statusHTML(id)}</label>`,
      )
      .join("");
  else if (op === "categoryId") {
    const categories = db.categories
      .filter((c) => c.systemId === state.systemId)
      .sort(compareOrder);
    content = `<div class="category-tree-list">${categoryRows(categories, null, new Set(categories.map((c) => c.id))) || "暂无分类"}</div>`;
  } else if (op === "delete") content = "物品将移入回收站，可恢复。";
  else
    content = `<div class="checkbox-list">${tagChoices("batchTag", [], op === "remove" ? new Set(items.flatMap((item) => getItemTags(item.id).map((tag) => tag.id))) : null)}</div>`;
  openModal(
    batchActions[op] + " · 已选 " + items.length + " 项",
    `<div id="batchValue">${content}</div>`,
    `<button class="btn" id="cancelBatch">取消</button>
     <button class="btn ${op === "delete" ? "danger" : "primary"}" id="confirmBatch">${op === "delete" ? "删除 " + items.length + " 项" : "确定"}</button>`,
  );
  let categoryId;
  if (op === "categoryId")
    bindCategoryPicker(
      document.getElementById("batchValue"),
      (id) => (categoryId = id),
    );
  document.getElementById("cancelBatch").onclick = closeModal;
  document.getElementById("confirmBatch").onclick = async () => {
    const values = [
      ...document.querySelectorAll("#batchValue input:checked"),
    ].map((x) => x.value);
    if (categoryId) values.push(categoryId);
    if (op === "delete") {
      if (
        !(await ask(
          "确定移入回收站： " + items.length + " 条物品记录吗？",
          "删除",
          true,
        ))
      )
        return;
    } else if (!values.length) return reportError("请至少选择一项");
    applyItems(
      items,
      op,
      op === "status"
        ? Number(values[0])
        : op === "categoryId"
          ? values[0]
          : values,
    );
  };
}

export function applyItems(items, op, value) {
  let changed;
  try {
    changed = applyBatch(items, op, value);
  } catch (error) {
    render();
    return reportError(error.message);
  }
  if (op === "delete" && items.some((item) => item.id === state.selectedItemId))
    state.selectedItemId = null;
  state.selection = null;
  closeModal();
  render();
  showToast(
    changed
      ? (op === "delete" ? "已删除" : "已更新") + " " + changed + " 项"
      : "没有变化",
  );
}
