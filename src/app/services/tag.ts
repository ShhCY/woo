import { updateDB } from "../core/database.ts";
import { now } from "../utils/date.ts";
import { uid } from "../utils/id.ts";

export function saveTag(id: string | null, name: string, color: string) {
  const key = id || uid("tag");
  return updateDB((draft) => {
    const tag = draft.tagDefinitions.find((x) => x.id === id);
    if (tag) {
      tag.name = name;
      tag.color = color;
    } else
      draft.tagDefinitions.push({
        id: key,
        name,
        color,
        createdAt: now(),
      });
    return key;
  });
}
export function removeTag(tagId: string) {
  updateDB((draft) => {
    draft.tagDefinitions = draft.tagDefinitions.filter((x) => x.id !== tagId);
    draft.itemTags = draft.itemTags.filter((x) => x.tagId !== tagId);
  });
}
