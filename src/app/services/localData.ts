import {
  withInventoryWrite,
  db,
  loadWarning,
  replaceDB,
} from "../core/database.ts";
import { showToast, ask, reportError } from "../components/feedback.ts";

import { difference } from "../core/lifecycle.ts";
import { readRaw } from "../repositories/inventory.ts";
import { DEFAULT_DB, deepClone } from "../core/model.ts";
import { validateImportedDB } from "../core/validation.ts";
import { resetNavigation } from "../router.ts";

export function downloadJSON(raw: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([raw], { type: "application/json;charset=utf-8" }),
  );
  try {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
export function exportJSON() {
  downloadJSON(
    loadWarning ? (readRaw() ?? "") : JSON.stringify(db, null, 2),
    "woo-inventory-data-" + new Date().toISOString().slice(0, 10) + ".json",
  );

  showToast("正在导出", "info");
}

export async function importJSON(file: File) {
  try {
    const imported: unknown = JSON.parse(await file.text());
    if (!validateImportedDB(imported)) throw Error("无效库存");
    if (
      !(await ask(
        (loadWarning ? "原库存损坏，无法比较。" : difference(db, imported)) +
          "\n" +
          "导入将覆盖本机库存。请先导出备份。",
        "导入并覆盖",
        true,
      ))
    )
      return;
    if (
      !imported.items.length &&
      db.items.length &&
      !(await ask("导入文件没有物品，将清空本机物品。", "仍然覆盖", true))
    )
      return;
    await withInventoryWrite(() => replaceDB(imported, "导入覆盖前"));
    resetNavigation();

    showToast("已导入");
  } catch (error) {
    reportError(
      "导入失败：" + (error instanceof Error ? error.message : String(error)),
      true,
    );
  }
}

export async function resetData() {
  if (!(await ask("清空本机库存？此操作不可撤销。", "清空数据", true))) return;
  if (
    !(await ask(
      "将清空所有系统、分类、物品、标签和属性。确认清空？",
      "清空数据",
      true,
    ))
  )
    return;
  await withInventoryWrite(() =>
    replaceDB(deepClone(DEFAULT_DB), "重置库存前"),
  );
  resetNavigation();

  showToast("本机库存已清空");
}
