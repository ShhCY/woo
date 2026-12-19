import { ask, reportError } from "../components/feedback.js";
import { renderCategoryTree } from "../components/categoryTree.js";
import { field, orderField, validOrder } from "../components/fields.js";
import { closeModal, openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { db } from "../core/database.js";
import { compareOrder, nextOrder } from "../core/model.js";
import { getCategory, getCategoryPath, getDescendantCategoryIds, getSystem } from "../core/query.js";
import { removeCategories, saveCategory } from "../services/category.js";
import { state } from "../state.js";
import { escapeHTML } from "../utils/format.js";
import { refreshSystemPage, render } from "../view.js";

export function openCategoryManager(systemId) {
  const managerExpanded = new Set(db.categories.filter((x) => x.systemId === systemId).map((x) => x.id));
  const system = getSystem(systemId);
  openModal(
    `${escapeHTML(system?.name || "")} · 分类管理`,
    `
      <div class="category-layout">
        <div>
          <div class="panel-title" style="margin-bottom:10px">分类树</div>
          <div id="categoryTree" class="tree">${renderCategoryTree(systemId, null, managerExpanded)}</div>
        </div>
        <div>
          <div class="panel-title" style="margin-bottom:10px">分类操作</div>
          <p class="muted" style="line-height:1.7">选择左侧分类后，可以编辑分类、添加子分类或删除分类。删除分类前，需要先处理该分类下的物品和子分类。</p>
          <div class="actions">
            <button class="btn primary" id="managerAddCategory">＋ 新建分类</button>
            <button class="btn" id="managerEditCategory" disabled>编辑分类</button>
            <button class="btn danger" id="managerDeleteCategory" disabled>删除分类</button>
          </div>
          <div id="selectedCategoryInfo" class="muted" style="margin-top:16px">尚未选择分类</div>
        </div>
      </div>
    `,
    `<button class="btn" id="closeCategoryManager">完成</button>`,
    true,
  );

  let selectedId = null;
  const refreshTree = () => {
    const tree = document.getElementById("categoryTree");
    if (tree) tree.innerHTML = renderCategoryTree(systemId, selectedId, managerExpanded);
    bindTreeEvents();
  };
  const bindTreeEvents = () => {
    document.querySelectorAll("[data-tree-category]").forEach((el) => {
      el.onclick = (event) => {
        if (event.target.closest("[data-toggle-category]")) return;
        selectedId = el.dataset.treeCategory;
        document.getElementById("managerEditCategory").disabled = false;
        document.getElementById("managerDeleteCategory").disabled = false;
        document.getElementById("selectedCategoryInfo").textContent = getCategoryPath(selectedId);
        refreshTree();
      };
    });
    document.querySelectorAll("#categoryTree [data-toggle-category]").forEach((el) => {
      el.onclick = (event) => {
        event.stopPropagation();
        const id = el.dataset.toggleCategory;
        if (managerExpanded.has(id)) managerExpanded.delete(id);
        else managerExpanded.add(id);
        refreshTree();
      };
    });
  };
  bindTreeEvents();

  document.getElementById("managerAddCategory").onclick = () => {
    openCategoryModal(systemId, null, selectedId, () => {
      managerExpanded.add(selectedId);
      refreshTree();
    });
  };
  document.getElementById("managerEditCategory").onclick = () => {
    if (selectedId) openCategoryModal(systemId, selectedId, null, refreshTree);
  };
  document.getElementById("managerDeleteCategory").onclick = () => {
    if (selectedId) deleteCategory(selectedId, refreshTree);
  };
  document.getElementById("closeCategoryManager").onclick = () => {
    closeModal();
    render();
  };
}

function openCategoryModal(systemId, categoryId = null, parentId = null, callback = null) {
  const category = categoryId ? getCategory(categoryId) : null;
  const blocked = new Set(categoryId ? getDescendantCategoryIds(categoryId) : []);
  const siblings = (parent) =>
    db.categories.filter((x) => x.systemId === systemId && (x.parentId || null) === parent);
  const parentOptions = [`<option value="">顶级分类</option>`];
  function appendParents(parent) {
    for (const x of siblings(parent).sort(compareOrder)) {
      if (blocked.has(x.id)) continue;
      parentOptions.push(
        `<option value="${escapeHTML(x.id)}" ${x.id === (category?.parentId ?? parentId) ? "selected" : ""}>${escapeHTML(getCategoryPath(x.id))}</option>`,
      );
      appendParents(x.id);
    }
  }
  appendParents(null);

  openModal(
    category ? "编辑分类" : "新建分类",
    `
      <div class="form-grid">
        ${field("分类名称", `<input class="form-control" id="categoryName" value="${escapeHTML(category?.name || "")}">`, true)}
        ${orderField("categorySort", category, siblings(category?.parentId ?? parentId))}
        ${field("上级分类", `<select class="form-control" id="categoryParent">${parentOptions.join("")}</select>`)}
        <div class="form-group full">
          <label class="form-label">描述</label>
          <textarea class="form-control" id="categoryDescription">${escapeHTML(category?.description || "")}</textarea>
        </div>
      </div>
    `,
    `<button class="btn" id="cancelModal">取消</button><button class="btn primary" id="saveCategoryBtn">保存</button>`,
  );
  document.getElementById("cancelModal").onclick = closeModal;
  if (!category) {
    const sortInput = document.getElementById("categorySort");
    let edited = false;
    sortInput.oninput = () => {
      edited = true;
    };
    document.getElementById("categoryParent").onchange = (event) => {
      if (!edited) sortInput.value = nextOrder(siblings(event.target.value || null));
    };
  }
  document.getElementById("saveCategoryBtn").onclick = () => {
    if (!validOrder("categorySort")) return;
    const name = document.getElementById("categoryName").value.trim();
    const newParentId = document.getElementById("categoryParent").value || null;
    if (!name) return reportError("请输入分类名称", "categoryName");
    if (newParentId && blocked.has(newParentId)) {
      return reportError("不能将分类移动到自身或其子分类下", "categoryParent");
    }
    if (
      db.categories.some(
        (x) =>
          x.systemId === systemId && x.parentId === newParentId && x.name === name && x.id !== categoryId,
      )
    )
      return reportError("同一上级分类下不能存在同名分类", "categoryName");

    const data = {
      systemId,
      parentId: newParentId,
      name,
      order: document.getElementById("categorySort").valueAsNumber,
      description: document.getElementById("categoryDescription").value.trim(),
    };
    saveCategory(categoryId, data);
    closeModal();
    if (callback) callback();
    if (state.page === "system" && state.systemId === systemId) refreshSystemPage();
    else if (!callback) render();
    showToast("分类已保存");
  };
}

async function deleteCategory(categoryId, callback = null) {
  if(db.categories.some(c=>c.parentId===categoryId))return reportError("请先移动或删除子分类");
  const ids = getDescendantCategoryIds(categoryId);
  const relatedItems = db.items.filter((x) => ids.includes(x.categoryId));
  if (relatedItems.length) {
    return reportError(`该分类及其子分类下还有 ${relatedItems.length} 条物品记录。请先移动或删除这些物品。`);
  }
  if (!(await ask(`确定删除分类「${getCategory(categoryId)?.name}」吗？`, "删除", true)))
    return;
  removeCategories(ids);
  if (callback) callback();
  else render();
  showToast("分类已删除");
}
