import { openModal } from "../components/modal.ts";
import { ask, reportError, showToast } from "../components/feedback.ts";
import { getCategory, getDescendantCategoryIds } from "../core/query.ts";
import { removeCategories } from "../services/category.ts";
import { state } from "../state.ts";
import { db } from "../core/database.ts";
import { render } from "../view.ts";
export function openCategoryManager(systemId: string) {
  openModal({ kind: "manager", systemId });
}
export async function deleteCategory(categoryId: string) {
  if (db.categories.some((c) => c.parentId === categoryId))
    return reportError("请先移动或删除子分类");
  const ids = getDescendantCategoryIds(categoryId);
  const relatedItems = db.items.filter((x) => ids.includes(x.categoryId));
  if (relatedItems.length) {
    return reportError(
      `该分类及其子分类下还有 ${relatedItems.length} 条物品记录。请先移动或删除这些物品。`,
    );
  }
  if (
    !(await ask(
      `确定删除分类「${getCategory(categoryId)?.name}」吗？`,
      "删除",
      true,
    ))
  )
    return;
  removeCategories(ids);
  if (state.categoryId === categoryId) state.categoryId = null;
  render();
  showToast("分类已删除");
}
