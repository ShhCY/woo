import { updateDB } from "../core/database.ts";
import { touch } from "../core/model.ts";
import { now } from "../utils/date.ts";
import { uid } from "../utils/id.ts";

export function saveCategory(id: string | null, data: Fields<Category>) {
  const savedId = id || uid("cat");
  updateDB((draft) => {
    const category = draft.categories.find((x) => x.id === id);
    if (category) {
      Object.assign(category, data);
      touch(category);
    } else
      draft.categories.push({
        id: savedId,
        ...data,
        createdAt: now(),
        updatedAt: now(),
      });
  });
  return savedId;
}
export function removeCategories(ids: string[]) {
  updateDB((draft) => {
    draft.categories = draft.categories.filter((x) => !ids.includes(x.id));
  });
}
