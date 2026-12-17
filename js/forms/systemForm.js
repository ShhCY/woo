import { ask, reportError } from "../components/feedback.js";
import { field, orderField, validOrder } from "../components/fields.js";
import { closeModal, openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { db } from "../core/database.js";
import { getSystem } from "../core/query.js";
import { removeSystem, saveSystem, systemReferences } from "../services/system.js";
import { state } from "../state.js";
import { escapeHTML } from "../utils/format.js";
import { render } from "../view.js";

export function openSystemModal(systemId = null) {
  const system = systemId ? getSystem(systemId) : null;
  openModal(
    system ? "编辑物品系统" : "新建物品系统",
    `
      <div class="form-grid">
        ${field("系统名称", `<input class="form-control" id="systemName" value="${escapeHTML(system?.name || "")}" placeholder="例如：运动用品">`, true)}
        ${orderField("systemSort", system, db.systems)}
        <div class="form-group full">
          <label class="form-label">描述</label>
          <textarea class="form-control" id="systemDescription">${escapeHTML(system?.description || "")}</textarea>
        </div>
      </div>
    `,
    `<button class="btn" id="cancelModal">取消</button>
     <button class="btn primary" id="saveSystemBtn">保存</button>`,
  );
  document.getElementById("cancelModal").onclick = closeModal;
  document.getElementById("saveSystemBtn").onclick = () => {
    if (!validOrder("systemSort")) return;
    const name = document.getElementById("systemName").value.trim();
    if (!name) return reportError("请输入系统名称", "systemName");
    if (db.systems.some((x) => x.name === name && x.id !== systemId))
      return reportError("系统名称不能重复", "systemName");
    const data = {
      name,
      description: document.getElementById("systemDescription").value.trim(),
      order: Number(document.getElementById("systemSort").value) || 0,
    };
    saveSystem(systemId, data);
    closeModal();
    render();
    showToast("系统已保存");
  };
}

/**
 * 删除系统。存在分类、物品或系统级属性定义时禁止删除，避免悬空引用。
 */
export async function deleteSystem(systemId) {
  const system = getSystem(systemId);
  if (!system) return showToast("系统不存在或已删除");

  const { categoryCount, itemCountInSystem, attributeCount } = systemReferences(systemId);

  if (categoryCount || itemCountInSystem || attributeCount) {
    const details = [];
    if (categoryCount) details.push(`${categoryCount} 个分类`);
    if (itemCountInSystem) details.push(`${itemCountInSystem} 条物品记录`);
    if (attributeCount) details.push(`${attributeCount} 个属性定义`);
    reportError(
      `无法删除系统「${system.name}」。\n\n该系统仍存在：\n${details.join("\n")}\n\n请先处理关联数据。`,
    );
    return;
  }

  if (!(await ask(`确定删除系统「${system.name}」吗？此操作不可撤销。`, "删除", true))) return;

  removeSystem(systemId);
  if (state.systemId === systemId) {
    state.page = "home";
    state.systemId = null;
    state.categoryId = null;
    state.selectedItemId = null;
  }
  render();
  showToast("系统已删除");
}
