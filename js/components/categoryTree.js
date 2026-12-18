import { current } from "../core/lifecycle.js";
import { db } from "../core/database.js";
import { compareOrder } from "../core/model.js";
import { getDescendantCategoryIds } from "../core/query.js";
import { escapeHTML } from "../utils/format.js";

export function categoryRows(categories, selected, expanded, mode = "pick") {
  const target = { filter: "data-category-filter", manage: "data-tree-category", pick: "data-pick-category" }[
    mode
  ];
  function rows(parent, depth) {
    return categories
      .filter((c) => (c.parentId || null) === parent)
      .map((c) => {
        const id = escapeHTML(c.id),
          name = escapeHTML(c.name);
        const children = rows(c.id, depth + 1);
        const open = expanded.has(c.id);
        const ids = mode === "manage" ? new Set(getDescendantCategoryIds(c.id)) : null;
        return `<div class="category-tree-node">
        <div class="category-tree-row" style="padding-left:${Math.min(depth * 18, 108)}px">
          ${
            children
              ? `<button type="button" class="category-tree-toggle" data-toggle-category="${id}"
            aria-expanded="${open}" aria-label="展开或折叠${name}"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${open ? "M3 5l4 4 4-4" : "M5 3l4 4-4 4"}"/></svg></button>`
              : '<span class="category-tree-toggle-placeholder"></span>'
          }
          <button type="button" class="btn small category-tree-filter" ${target}="${id}" aria-pressed="${selected === c.id}">
            <span class="category-tree-label">${name}</span>
            ${ids ? `<span class="tree-count">${db.items.filter(current).filter((i) => ids.has(i.categoryId)).length}</span>` : ""}
          </button>
        </div>
        ${children ? `<div class="category-tree-children" ${open ? "" : "hidden"}>${children}</div>` : ""}
      </div>`;
      })
      .join("");
  }
  return rows(null, 0);
}

export function bindCategoryPicker(root, choose) {
  root.onclick = (event) => {
    const toggle = event.target.closest("[data-toggle-category]");
    if (toggle) {
      const children = toggle.parentElement.nextElementSibling;
      children.hidden = !children.hidden;
      toggle.textContent = children.hidden ? "▸" : "▾";
      toggle.setAttribute("aria-expanded", String(!children.hidden));
      return;
    }
    const option = event.target.closest("[data-pick-category]");
    if (!option) return;
    root
      .querySelectorAll("[data-pick-category]")
      .forEach((el) => el.setAttribute("aria-pressed", String(el === option)));
    choose(option.dataset.pickCategory);
  };
}

// 保留表单的选项范围和 change 校验，统一可见的选择控件。
export function categoryOptions(systemId, selectedId = "") {
  const categories = db.categories.filter((x) => x.systemId === systemId);
  const output = [];
  const visit = (parentId, depth) => {
    categories
      .filter((x) => x.parentId === parentId)
      .sort(compareOrder)
      .forEach((x) => {
        output.push(
          `<option value="${escapeHTML(x.id)}" ${x.id === selectedId ? "selected" : ""}>${"　".repeat(depth)}${escapeHTML(x.name)}</option>`,
        );
        visit(x.id, depth + 1);
      });
  };
  visit(null, 0);
  return output.join("");
}
export function renderCategoryTree(systemId, selectedId, managerExpanded) {
  const categories = db.categories.filter((c) => c.systemId === systemId).sort(compareOrder);
  return (
    categoryRows(categories, selectedId, managerExpanded, "manage") || '<div class="empty">暂无分类</div>'
  );
}
