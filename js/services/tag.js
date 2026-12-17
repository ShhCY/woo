import { updateDB } from "../core/database.js";
import { now } from "../utils/date.js";
import { uid } from "../utils/id.js";

export function saveTag(id, name, color) {
  updateDB((draft) => {
    const tag = draft.tagDefinitions.find((x) => x.id === id);
    if (tag) {
      tag.name = name;
      tag.color = color;
    } else draft.tagDefinitions.push({ id: uid("tag"), name, color, createdAt: now() });
  });
}
export function removeTag(tagId) {
  updateDB((draft) => {
    draft.tagDefinitions = draft.tagDefinitions.filter((x) => x.id !== tagId);
    draft.itemTags = draft.itemTags.filter((x) => x.tagId !== tagId);
  });
}
