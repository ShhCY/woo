import { db, updateDB } from "../core/database.js";
import { touch } from "../core/model.js";
import { now } from "../utils/date.js";
import { uid } from "../utils/id.js";

export function saveSystem(id, data) {
  updateDB((draft) => {
    const system = draft.systems.find((x) => x.id === id);
    if (system) {
      Object.assign(system, data);
      touch(system);
    } else draft.systems.push({ id: uid("sys"), ...data, createdAt: now(), updatedAt: now() });
  });
}
export function removeSystem(systemId) {
  updateDB((draft) => {
    draft.systems = draft.systems.filter((x) => x.id !== systemId);
  });
}
export function systemReferences(systemId) {
  const categoryCount = db.categories.filter((x) => x.systemId === systemId).length;
  const itemCountInSystem = db.items.filter((x) => x.systemId === systemId).length;
  const attributeCount = db.attributeDefinitions.filter((x) => x.systemId === systemId).length;
  return { categoryCount, itemCountInSystem, attributeCount };
}
