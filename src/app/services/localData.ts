import { showToast, ask, reportError } from "../components/feedback.ts";

import { difference } from "../core/lifecycle.ts";
import { STORAGE_KEY } from "../config.ts";
import { db, loadWarning, replaceDB } from "../core/database.ts";
import { DEFAULT_DB, deepClone } from "../core/model.ts";
import { validateImportedDB } from "../core/validation.ts";
import { resetNavigation } from "../router.ts";
import { render } from "../view.ts";

export function exportJSON() {
  const blob = new Blob(
    [
      loadWarning
        ? (localStorage.getItem(STORAGE_KEY) ?? "")
        : JSON.stringify(db, null, 2),
    ],
    {
      type: "application/json;charset=utf-8",
    },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `woo-inventory-data-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("数据导出已开始");
}

export function importJSON(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const imported: unknown = JSON.parse(String(reader.result));
      if (!validateImportedDB(imported)) throw Error("无效库存");
      if (
        !(await ask(
          (loadWarning ? "原库存损坏，无法比较。" : difference(db, imported)) +
            "\n" +
            "导入将覆盖当前浏览器中的全部数据，建议先导出备份。确定继续吗？",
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
      replaceDB(imported, "导入覆盖前");
      resetNavigation();
      render();
      showToast("数据导入成功");
    } catch (error) {
      reportError(
        "导入失败：" + (error instanceof Error ? error.message : String(error)),
      );
    } finally {
      (event.target as HTMLInputElement).value = "";
    }
  };
  reader.onerror = () => {
    (event.target as HTMLInputElement).value = "";
    reportError("文件读取失败，请检查文件后重试。");
  };
  reader.readAsText(file, "utf-8");
}

export async function resetData() {
  if (
    !(await ask(
      "确定清空当前数据并重新初始化吗？此操作不可撤销。",
      "清空数据",
      true,
    ))
  )
    return;
  if (
    !(await ask(
      "再次确认：当前所有系统、分类、物品、标签和属性都会被清空。",
      "清空数据",
      true,
    ))
  )
    return;
  replaceDB(deepClone(DEFAULT_DB), "重置库存前");
  resetNavigation();
  render();
  showToast("数据已重新初始化");
}
