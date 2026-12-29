import { openModal } from "../components/modal.ts";
import { db } from "../core/database.ts";
import { getItem } from "../core/query.ts";
export function openItemModal(
  systemId: string | null = null,
  categoryId: string | null = null,
  id: string | null = null,
  copyId: string | null = null,
) {
  if (!id && !copyId) {
    if (!db.systems.length)
      return openModal({
        kind: "definition",
        type: "system",
        id: null,
        afterCreate: (sys) => openItemModal(sys),
      });
    if (!systemId && db.systems.length === 1) systemId = db.systems[0].id;
  }
  const item = getItem(id || copyId);
  openModal({
    kind: "item",
    item,
    copy: !!copyId,
    systemId: item?.systemId || systemId || "",
    categoryId: item?.categoryId || categoryId || "",
  });
}
