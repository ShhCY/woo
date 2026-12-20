import { openModal } from "../components/modal.ts";
import { getItem } from "../core/query.ts";
export function openItemModal(
  systemId: string | null = null,
  categoryId: string | null = null,
  id: string | null = null,
  copyId: string | null = null,
) {
  const item = getItem(id || copyId);
  openModal({
    kind: "item",
    item,
    copy: !!copyId,
    systemId: item?.systemId || systemId || "",
    categoryId: item?.categoryId || categoryId || "",
  });
}
