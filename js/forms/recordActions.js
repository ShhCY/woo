import { db } from "../core/database.js";
import {
  getCategoryPath,
  getItemTags,
  getItemAttributes,
  getAttribute,
  getSystem,
} from "../core/query.js";
import { reasons } from "../core/lifecycle.js";
import { archive, changeRecords, mergeTarget } from "../services/records.js";
import { state } from "../state.js";
import { render } from "../view.js";

import { ask, reportError } from "../components/feedback.js";
import { openModal, closeModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { escapeHTML as e } from "../utils/format.js";

const options = (values) =>
  values.map((v) => `<option>${e(v)}</option>`).join("");
export function archiveDialog(items, editing = false, onSaved) {
  const item = items[0],
    single = items.length === 1;
  openModal(
    editing
      ? "编辑归档"
      : state.selection
        ? "归档物品 · 已选 " + items.length + " 项"
        : "归档物品",
    `
    <div class="form-grid"><label>原因<select class="form-control" id="archiveReason">${options(reasons)}</select></label>
    <label>归档日期<input class="form-control" id="archiveDate" type="date"></label>
    ${single && !editing ? `<label>归档数量<input class="form-control" id="archiveQty" type="number" min="1" max="${item.quantity}" value="${item.quantity}"></label>` : ""}
    <label>说明<textarea class="form-control" id="archiveNote"></textarea></label></div>`,
    '<button class="btn" id="cancelModal">取消</button><button class="btn primary" id="saveArchive">保存</button>',
  );
  const el = (id) => document.getElementById(id);
  el("archiveDate").value = editing
    ? item.archivedAt.slice(0, 10)
    : new Date().toLocaleDateString("sv-SE");
  if (editing) {
    el("archiveReason").value = item.archiveReason;
    el("archiveNote").value = item.archiveNote || "";
  }
  el("cancelModal").onclick = closeModal;
  el("saveArchive").onclick = () => {
    try {
      archive(
        items.map((i) => i.id),
        {
          archiveReason: el("archiveReason").value,
          archivedAt: el("archiveDate").value,
          archiveNote: el("archiveNote").value,
        },
        el("archiveQty")?.valueAsNumber,
        editing,
      );
      closeModal();
      onSaved?.();
      state.selection = null;
      render();
      showToast("归档已保存");
    } catch (error) {
      reportError(error.message);
    }
  };
}

const el = (id) => document.getElementById(id);
export function inspectRecord(i) {
  const lines = [
    getSystem(i.systemId)?.name,
    getCategoryPath(i.categoryId) || "原分类已失效",
    "数量 × " + i.quantity,
    i.description,
    getItemTags(i.id)
      .map((t) => t.name)
      .join("、"),
    ...getItemAttributes(i.id).map(
      (a) =>
        (getAttribute(a.attributeId)?.name || "属性") + " · " + String(a.value),
    ),
    i.archiveReason,
    i.archiveNote,
  ];
  openModal(
    e(i.name),
    lines
      .filter(Boolean)
      .map((line) => "<p>" + e(line) + "</p>")
      .join(""),
    '<button class="btn" id="closeRecord">关闭</button>',
  );
  el("closeRecord").onclick = closeModal;
}
export async function applyRecords(action, ids, rows, trash) {
  try {
    const label = { restore: "恢复", delete: "移入回收站", purge: "永久删除" }[
      action
    ];
    if (
      !ids.size ||
      !(await ask(
        label +
          " " +
          ids.size +
          " 条记录？" +
          (action === "purge" ? "永久删除后仅能通过备份找回。" : ""),
        label,
        action !== "restore",
      ))
    )
      return;
    const merge =
      !trash &&
      action === "restore" &&
      rows.some((i) => ids.has(i.id) && mergeTarget(db, i)) &&
      (await ask(
        "将匹配的部分归档数量加回来源物品？取消将恢复为独立物品。",
        "合并数量",
      ));
    const missing =
      action === "restore"
        ? rows.filter(
            (i) =>
              ids.has(i.id) &&
              !db.categories.some((c) => c.id === i.categoryId),
          )
        : [];
    const finish = (replacements = {}) => {
      changeRecords(
        ids,
        trash ? "trash" : "archive",
        action,
        merge,
        replacements,
      );
      render();
      showToast("记录已" + label);
    };
    if (!missing.length) return finish();
    openModal(
      "选择恢复分类",
      missing
        .map(
          (i) =>
            `<label>${e(i.name)}<select class="form-control" data-reassign="${e(i.id)}"><option value="">请选择</option>${db.categories
              .filter((c) => c.systemId === i.systemId)
              .map(
                (c) =>
                  `<option value="${e(c.id)}">${e(getCategoryPath(c.id))}</option>`,
              )
              .join("")}</select></label>`,
        )
        .join(""),
      '<button class="btn primary" id="restoreCategory">恢复</button>',
    );
    el("restoreCategory").onclick = () => {
      try {
        const replacements = Object.fromEntries(
          [...document.querySelectorAll("[data-reassign]")].map((s) => [
            s.dataset.reassign,
            s.value,
          ]),
        );
        if (Object.values(replacements).some((v) => !v))
          throw Error("请为每条记录选择分类；如无可用分类，请先在系统页新建。");
        finish(replacements);
        closeModal();
      } catch (error) {
        reportError(error.message);
      }
    };
  } catch (error) {
    reportError(error.message);
  }
}
