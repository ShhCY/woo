import { withInventoryWrite } from "../core/database.ts";
import { openModal } from "../components/modal.ts";
import { ask, explain, showToast } from "../components/feedback.ts";
import { getSystem } from "../core/query.ts";
import { removeSystem, systemReferences } from "../services/system.ts";
import { state } from "../state.ts";
import { navigate } from "../router";
export function openSystemModal(id: string | null = null) {
  openModal({ kind: "definition", type: "system", id });
}
export async function deleteSystem(systemId: string) {
  const system = getSystem(systemId);
  if (!system) return showToast("系统不存在或已删除", "warning");

  const { categoryCount, itemCountInSystem, attributeCount } =
    systemReferences(systemId);

  if (categoryCount || itemCountInSystem || attributeCount) {
    const rows: [string, number][] = [
      ["物品记录", itemCountInSystem],
      ["分类", categoryCount],
      ["属性定义", attributeCount],
    ];
    explain(
      "暂时无法删除系统",
      "「" + system.name + "」仍有关联数据。",
      rows.filter(([, count]) => count > 0),
      (itemCountInSystem ? "物品统计包含归档和回收站记录。" : "") +
        "请先处理关联数据。",
    );
    return;
  }

  if (
    !(await ask(`删除系统「${system.name}」？此操作不可撤销。`, "删除", true))
  )
    return;

  await withInventoryWrite(() => removeSystem(systemId));
  if (state.systemId === systemId) {
    void navigate("home");
    state.selectedItemId = null;
  }

  showToast("系统已删除");
}
