import { db, updateDB } from "../core/database.ts";
import { touch } from "../core/model.ts";
import { now } from "../utils/date.ts";
import { uid } from "../utils/id.ts";

export function saveSystem(id: string | null, data: Fields<System>) {
  const savedId = id || uid("sys");
  updateDB((draft) => {
    const system = draft.systems.find((x) => x.id === id);
    if (system) {
      Object.assign(system, data);
      touch(system);
    } else
      draft.systems.push({
        id: savedId,
        ...data,
        createdAt: now(),
        updatedAt: now(),
      });
  });
  return savedId;
}
export function removeSystem(systemId: string | null) {
  updateDB((draft) => {
    draft.systems = draft.systems.filter((x) => x.id !== systemId);
  });
}
export function systemReferences(systemId: string | null) {
  const categoryCount = db.categories.filter(
    (x) => x.systemId === systemId,
  ).length;
  const itemCountInSystem = db.items.filter(
    (x) => x.systemId === systemId,
  ).length;
  const attributeCount = db.attributeDefinitions.filter(
    (x) => x.systemId === systemId,
  ).length;
  return { categoryCount, itemCountInSystem, attributeCount };
}
