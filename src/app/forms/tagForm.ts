import { openModal } from "../components/modal.ts";
import { ask, showToast } from "../components/feedback.ts";
import { getTag } from "../core/query.ts";
import { removeTag } from "../services/tag.ts";

export function openTagModal(
  id: string | null = null,
  afterCreate?: (id: string) => void,
) {
  openModal({ kind: "definition", type: "tag", id, afterCreate });
}
export async function deleteTag(tagId: string) {
  const tag = getTag(tagId);
  if (
    !tag ||
    !(await ask(
      `确定删除标签「${tag.name}」吗？删除后只解除标签关联，不删除物品。`,
      "删除",
      true,
    ))
  )
    return;
  removeTag(tagId);

  showToast("标签已删除");
}
