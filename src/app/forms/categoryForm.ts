import { withInventoryWrite, db } from "../core/database.ts";
import { openModal } from "../components/modal.ts";
import { ask, explain, showToast } from "../components/feedback.ts";
import { getCategory, getDescendantCategoryIds } from "../core/query.ts";
import { removeCategories } from "../services/category.ts";
import { state } from "../state.ts";

export function openCategoryManager(systemId: string) {
  openModal({ kind: "manager", systemId });
}
export async function deleteCategory(categoryId: string) {
  const ids = getDescendantCategoryIds(categoryId);
  const rows: [string, number][] = [
    ["子分类", ids.length - 1],
    [
      "物品记录",
      db.items.filter((x) => x.categoryId && ids.includes(x.categoryId)).length,
    ],
    [
      "属性定义",
      db.attributeDefinitions.filter(
        (a) => a.categoryId && ids.includes(a.categoryId),
      ).length,
    ],
  ];
  if (rows.some(([, n]) => n))
    return explain(
      "暂时无法删除分类",
      "「" + getCategory(categoryId)?.name + "」仍有关联数据。",
      rows.filter(([, n]) => n > 0),
      "统计包含下级分类、归档和回收站。请先移走或处理关联数据。",
    );
  if (
    !(await ask(`删除分类「${getCategory(categoryId)?.name}」？`, "删除", true))
  )
    return;
  await withInventoryWrite(() => removeCategories(ids));
  if (state.categoryId === categoryId) state.categoryId = null;

  showToast("分类已删除");
}
