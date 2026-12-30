import { withInventoryWrite, db } from "../core/database.ts";
import { missingFields, type Supplements } from "../services/move.ts";
import { openModal } from "../components/modal.ts";
import { ask, reportError, showToast } from "../components/feedback.ts";
import { changeRecords, mergeTarget } from "../services/records.ts";

export function archiveDialog(items: Item[], editing = false) {
  openModal({ kind: "archive", items, editing });
}
export function inspectRecord(item: Item) {
  openModal({ kind: "detail", item });
}
export async function applyRecords(
  action: "restore" | "delete" | "purge",
  ids: Set<string>,
  rows: Item[],
  trash: boolean,
) {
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
              ((i.categoryId !== null &&
                !db.categories.some((c) => c.id === i.categoryId)) ||
                (!(trash && i.archivedAt) &&
                  missingFields(i, i.categoryId).length > 0)),
          )
        : [];
    const finish = async (replacements = {}, values: Supplements = {}) => {
      await withInventoryWrite(() =>
        changeRecords(
          ids,
          trash ? "trash" : "archive",
          action,
          merge,
          replacements,
          values,
        ),
      );

      showToast("记录已" + label);
    };
    if (!missing.length) return await finish();
    openModal({ kind: "restore", items: missing, finish });
  } catch (e) {
    reportError(e instanceof Error ? e.message : String(e));
  }
}
