import { updateDB } from "../core/database.ts";
import { touch } from "../core/model.ts";
import { now } from "../utils/date.ts";
import { uid } from "../utils/id.ts";

export function saveAttribute(id: string | null, data: Fields<Attribute>) {
  updateDB((draft) => {
    const attr = draft.attributeDefinitions.find((x) => x.id === id);
    if (attr) {
      Object.assign(attr, data);
      touch(attr);
    } else {
      draft.attributeDefinitions.push({
        id: uid("attr"),
        ...data,
        createdAt: now(),
        updatedAt: now(),
      });
    }
  });
}
export function removeAttribute(attributeId: string) {
  updateDB((draft) => {
    draft.attributeDefinitions = draft.attributeDefinitions.filter(
      (x) => x.id !== attributeId,
    );
    draft.itemAttributes = draft.itemAttributes.filter(
      (x) => x.attributeId !== attributeId,
    );
  });
}
