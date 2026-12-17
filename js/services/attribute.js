import { updateDB } from "../core/database.js";
import { touch } from "../core/model.js";
import { now } from "../utils/date.js";
import { uid } from "../utils/id.js";

export function saveAttribute(id, data) {
  updateDB((draft) => {
    const attr = draft.attributeDefinitions.find((x) => x.id === id);
    if (attr) {
      Object.assign(attr, data);
      touch(attr);
    } else {
      draft.attributeDefinitions.push({ id: uid("attr"), ...data, createdAt: now(), updatedAt: now() });
    }
  });
}
export function removeAttribute(attributeId) {
  updateDB((draft) => {
    draft.attributeDefinitions = draft.attributeDefinitions.filter((x) => x.id !== attributeId);
    draft.itemAttributes = draft.itemAttributes.filter((x) => x.attributeId !== attributeId);
  });
}
