import { updateDB } from "../core/database.js";
import { touch } from "../core/model.js";
import { now } from "../utils/date.js";
import { uid } from "../utils/id.js";

export function saveCategory(id, data) {
  updateDB((draft) => {
    const category = draft.categories.find((x) => x.id === id);
    if (category) {
      Object.assign(category, data);
      touch(category);
    } else draft.categories.push({ id: uid("cat"), ...data, createdAt: now(), updatedAt: now() });
  });
}
export function removeCategories(ids) {
  updateDB((draft) => {
    draft.categories = draft.categories.filter((x) => !ids.includes(x.id));
  });
}
