import { db } from "../core/database.js";
import { getCategoryPath, getItemTags, getItemAttributes, getAttribute, getSystem } from "../core/query.js";
import { reasons } from "../core/lifecycle.js";
import { archive, changeRecords, mergeTarget } from "../services/records.js";
import { state } from "../state.js";
import { render } from "../view.js";
import { renderPageHeader } from "../components/pageHeader.js";
import { ask, reportError } from "../components/feedback.js";
import { openModal, closeModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { escapeHTML as e } from "../utils/format.js";
import { formatDate } from "../utils/date.js";

const options = (values) => values.map((v) => `<option>${e(v)}</option>`).join("");
export function archiveDialog(items, editing = false, onSaved) {
  const item = items[0],
    single = items.length === 1;
  openModal(
    editing ? "编辑归档" : "归档 " + items.length + " 条物品",
    `
    <div class="form-grid"><label>原因<select class="form-control" id="archiveReason">${options(reasons)}</select></label>
    <label>归档日期<input class="form-control" id="archiveDate" type="date"></label>
    ${single && !editing ? `<label>归档数量<input class="form-control" id="archiveQty" type="number" min="1" max="${item.quantity}" value="${item.quantity}"></label>` : ""}
    <label>说明<textarea class="form-control" id="archiveNote"></textarea></label></div>`,
    '<button class="btn" id="cancelModal">取消</button><button class="btn primary" id="saveArchive">保存</button>',
  );
  const el = (id) => document.getElementById(id);
  el("archiveDate").value = editing ? item.archivedAt.slice(0, 10) : new Date().toLocaleDateString("sv-SE");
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
export function renderRecords() {
  const trash = state.page === "trash";
  return (
    renderPageHeader(trash ? "回收站" : "物品归档") +
    `<section class="panel"><div class="panel-body">
    <div class="actions"><input class="field" type="search" placeholder="搜索物品" aria-label="搜索记录" id="recordSearch">
    <select class="field" aria-label="系统" id="recordSystem"><option value="">全部系统</option>${db.systems.map((s) => `<option value="${e(s.id)}">${e(s.name)}</option>`).join("")}</select>
    <select class="field" aria-label="归档原因" id="recordReason"><option value="">全部原因</option>${options(reasons)}</select>
    <select class="field" aria-label="排序" id="recordSort">${options(["最新优先", "最早优先", "名称"])}</select></div>
    <p id="recordCount"></p><div class="actions"><label><input type="checkbox" id="recordAll"> 全选</label>
    <button class="btn" id="recordRestore">恢复</button><button class="btn danger" id="recordDelete">${trash ? "永久删除" : "移入回收站"}</button>
    ${trash ? '<button class="btn danger" id="recordEmpty">清空回收站</button>' : ""}</div><div id="recordRows"></div></div></section>`
  );
}
export function bindRecords() {
  const el = (id) => document.getElementById(id),
    trash = state.page === "trash",
    date = (i) => (trash ? i.deletedAt : i.archivedAt);
  const all = db.items.filter((i) => (trash ? i.deletedAt : i.archivedAt && !i.deletedAt));
  let rows,
    selected = new Set();
  function counts() {
    el("recordCount").textContent =
      rows.length +
      " 条物品记录 · 共 " +
      rows.reduce((n, i) => n + i.quantity, 0) +
      " 件 · 已选 " +
      selected.size +
      " 条";
    el("recordAll").checked = rows.length > 0 && selected.size === rows.length;
    el("recordDelete").disabled = el("recordRestore").disabled = !selected.size;
  }
  function draw() {
    selected.clear();
    rows = all.filter(
      (i) =>
        [i.name, i.description, i.archiveNote, i.archiveReason]
          .join(" ")
          .toLowerCase()
          .includes(el("recordSearch").value.trim().toLowerCase()) &&
        (!el("recordSystem").value || i.systemId === el("recordSystem").value) &&
        (!el("recordReason").value || i.archiveReason === el("recordReason").value),
    );
    const sort = el("recordSort").selectedIndex;
    rows.sort((a, b) =>
      sort === 2 ? a.name.localeCompare(b.name) : date(a).localeCompare(date(b)) * (sort === 1 ? 1 : -1),
    );
    el("recordRows").innerHTML =
      rows
        .map(
          (i) =>
            `<div class="management-row"><input type="checkbox" aria-label="选择${e(i.name)}" data-record="${e(i.id)}"><button class="btn" data-inspect="${e(i.id)}">${e(i.name)} × ${i.quantity}</button><span class="muted">${e(i.archiveReason || "")} ${formatDate(date(i))} ${e(i.archiveNote || "")}</span>${trash ? "" : `<button class="btn small" data-edit="${e(i.id)}">编辑归档</button>`}</div>`,
        )
        .join("") || '<div class="empty">暂无符合条件的记录</div>';
    counts();
  }
  draw();
  for (const key of ["recordSearch", "recordSystem", "recordReason", "recordSort"]) el(key).oninput = draw;
  el("recordRows").onchange = (event) => {
    const id = event.target.dataset.record;
    event.target.checked ? selected.add(id) : selected.delete(id);
    counts();
  };
  el("recordRows").onclick = (event) => {
    if (event.target.dataset.inspect) {
      const i = rows.find((row) => row.id === event.target.dataset.inspect);
      const lines = [
        getSystem(i.systemId)?.name,
        getCategoryPath(i.categoryId) || "原分类已失效",
        "数量 × " + i.quantity,
        i.description,
        getItemTags(i.id)
          .map((t) => t.name)
          .join("、"),
        ...getItemAttributes(i.id).map(
          (a) => (getAttribute(a.attributeId)?.name || "属性") + " · " + String(a.value),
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
    } else if (event.target.dataset.edit)
      archiveDialog([rows.find((i) => i.id === event.target.dataset.edit)], true);
  };
  el("recordAll").onchange = (event) => {
    selected = new Set(event.target.checked ? rows.map((i) => i.id) : []);
    el("recordRows")
      .querySelectorAll("input")
      .forEach((box) => (box.checked = event.target.checked));
    counts();
  };
  async function apply(action, ids) {
    try {
      const label = { restore: "恢复", delete: "移入回收站", purge: "永久删除" }[action];
      if (
        !ids.size ||
        !(await ask(
          label + " " + ids.size + " 条记录？" + (action === "purge" ? "永久删除后仅能通过备份找回。" : ""),
          label,
          action !== "restore",
        ))
      )
        return;
      const merge =
        !trash &&
        action === "restore" &&
        rows.some((i) => ids.has(i.id) && mergeTarget(db, i)) &&
        (await ask("将匹配的部分归档数量加回来源物品？取消将恢复为独立物品。", "合并数量"));
      const missing =
        action === "restore"
          ? rows.filter((i) => ids.has(i.id) && !db.categories.some((c) => c.id === i.categoryId))
          : [];
      const finish = (replacements = {}) => {
        changeRecords(ids, state.page, action, merge, replacements);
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
                .map((c) => `<option value="${e(c.id)}">${e(getCategoryPath(c.id))}</option>`)
                .join("")}</select></label>`,
          )
          .join(""),
        '<button class="btn primary" id="restoreCategory">恢复</button>',
      );
      el("restoreCategory").onclick = () => {
        try {
          const replacements = Object.fromEntries(
            [...document.querySelectorAll("[data-reassign]")].map((s) => [s.dataset.reassign, s.value]),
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
  el("recordRestore").onclick = () => apply("restore", new Set(selected));
  el("recordDelete").onclick = () => apply(trash ? "purge" : "delete", new Set(selected));
  if (trash) el("recordEmpty").onclick = () => apply("purge", new Set(all.map((i) => i.id)));
}
