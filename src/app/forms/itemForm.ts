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
    const target =
      systemId ??
      (db.systems.length === 1 || db.categories.length === 0
        ? db.systems[0].id
        : null);
    if (target && !db.categories.some((c) => c.systemId === target))
      return openModal({
        kind: "definition",
        type: "category",
        systemId: target,
        id: null,
        afterCreate: (cat) => openItemModal(target, cat),
      });
    systemId = target;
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
