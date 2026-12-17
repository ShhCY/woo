import { bindCategoryPicker, categoryRows } from "./categoryTree.js";
import { dismissPopup, popup } from "./menu.js";
import { expandParents, getCategory, getCategoryPath } from "../core/query.js";

export function bindScopePickers(root) {
  const controls = [];
  for (const select of root.querySelectorAll(
    "#itemSystem,#attrSystem,#itemCategory,#attrCategory,#categoryParent",
  )) {
    const system = select.id.endsWith("System");
    const button = document.createElement("button");
    button.id = select.id + "Button";
    button.type = "button";
    button.className = "form-control scope-picker";
    button.setAttribute("aria-haspopup", system ? "menu" : "dialog");
    button.setAttribute("aria-expanded", "false");
    select.hidden = true;
    select.after(button);
    const sync = () => {
      button.textContent =
        (!system && select.value ? getCategoryPath(select.value) : select.selectedOptions[0]?.textContent) ||
        "请选择";
      button.title = button.textContent;
    };
    controls.push(sync);
    sync();
    button.onclick = () => {
      const choose = (value) => {
        if (value === select.value) return;
        select.value = value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      };
      const options = [...select.options];
      if (system) {
        popup(
          button,
          [{ entries: options.map((o) => [o.value, o.textContent]), current: select.value }],
          choose,
        );
        return;
      }
      const expanded = new Set();
      expandParents(select.value, expanded);
      const tree = document.createElement("div");
      tree.className = "category-tree-list";
      const categories = options
        .slice(1)
        .map((o) => getCategory(o.value))
        .filter(Boolean);
      const empty =
        select.id === "itemCategory"
          ? ""
          : `<button type="button" class="btn small category-tree-filter" data-pick-category="" aria-pressed="${!select.value}">${options[0].textContent}</button>`;
      tree.innerHTML = empty + categoryRows(categories, select.value, expanded);
      if (!tree.childElementCount)
        tree.innerHTML = '<div class="muted">当前没有可选分类，请先选择系统或创建分类</div>';
      bindCategoryPicker(tree, (value) => {
        dismissPopup(true);
        choose(value);
      });
      popup(button, [], choose, tree);
    };
  }
  root.querySelector(".modal").addEventListener("change", () => controls.forEach((sync) => sync()));
}
