import { withInventoryWrite } from "../core/database.ts";
import { openModal, closeModal } from "./modal.ts";
import { reportError, showToast } from "./feedback.ts";
import { popup } from "./menu.ts";
import { archiveDialog } from "../forms/recordActions.ts";
import { applyBatch } from "../services/batch.ts";
import { getFilteredItems } from "../services/search.ts";
import { state } from "../state.ts";

export const batchActions: Record<string, string> = {
  archive: "归档物品",
  status: "修改状态",
  categoryId: "移动物品",
  add: "添加标签",
  remove: "移除标签",
  delete: "删除物品",
};
export function openBatch(event: MouseEvent) {
  const items = getFilteredItems(state.systemId).filter((i) =>
    state.selection?.has(i.id),
  );
  if (!items.length) return;
  const key = (event.currentTarget as HTMLElement).dataset.batch;
  if (key)
    return key === "archive" ? archiveDialog(items) : batchDialog(items, key);
  popup(
    event.currentTarget,
    [{ entries: Object.entries(batchActions).slice(3) }],
    (op) => (op === "archive" ? archiveDialog(items) : batchDialog(items, op)),
  );
}
function batchDialog(items: Item[], op: string) {
  openModal({ kind: "batch", items, op });
}
export function openQuantity(item: Item) {
  batchDialog([item], "quantity");
}
export async function applyItems(
  items: Item[],
  op: string,
  value: string | number | string[],
) {
  let changed;
  try {
    changed = await withInventoryWrite(() => applyBatch(items, op, value));
  } catch (error) {
    return reportError(error instanceof Error ? error.message : String(error));
  }
  if (op === "delete" && items.some((item) => item.id === state.selectedItemId))
    state.selectedItemId = null;
  state.selection = null;
  closeModal();

  showToast(
    changed
      ? (op === "delete" ? "已删除" : "已更新") + " " + changed + " 项"
      : "没有变化",
    changed ? "success" : "info",
  );
}
