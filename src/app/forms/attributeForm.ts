import { withInventoryWrite } from "../core/database.ts";
import { openModal } from "../components/modal.ts";
import { ask, showToast } from "../components/feedback.ts";
import { getAttribute } from "../core/query.ts";
import { removeAttribute } from "../services/attribute.ts";

export function openAttributeModal(id: string | null = null) {
  openModal({ kind: "definition", type: "attribute", id });
}
export async function deleteAttribute(attributeId: string) {
  const attr = getAttribute(attributeId);
  if (
    !attr ||
    !(await ask(
      `删除属性「${attr.name}」？关联的物品属性值也会被删除。`,
      "删除",
      true,
    ))
  )
    return;
  await withInventoryWrite(() => removeAttribute(attributeId));

  showToast("属性已删除");
}
