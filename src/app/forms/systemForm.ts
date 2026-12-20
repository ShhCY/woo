import { openModal } from "../components/modal.ts";
import { ask, reportError, showToast } from "../components/feedback.ts";
import { getSystem } from "../core/query.ts";
import { removeSystem, systemReferences } from "../services/system.ts";
import { state } from "../state.ts";
import { render } from "../view.ts";
export function openSystemModal(id: string | null = null) {
  openModal({ kind: "definition", type: "system", id });
}
export async function deleteSystem(systemId: string) {
  const system = getSystem(systemId);
  if (!system) return showToast("系统不存在或已删除");

  const { categoryCount, itemCountInSystem, attributeCount } =
    systemReferences(systemId);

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

  if (
    !(await ask(
      `确定删除系统「${system.name}」吗？此操作不可撤销。`,
      "删除",
      true,
    ))
  )
    return;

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
