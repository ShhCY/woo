import { popup } from "./menu.js";
import { queueViewSave } from "../router.js";
import { SORT_OPTIONS } from "../services/search.js";
import { state } from "../state.js";

export function sortControl(showCurrent = false) {
  return `<button type="button" class="${showCurrent ? "btn" : "field"} item-sort" aria-haspopup="menu" aria-expanded="false"
    title="${SORT_OPTIONS.get(state.sort)}" aria-label="物品排序，${SORT_OPTIONS.get(state.sort)}">${showCurrent ? SORT_OPTIONS.get(state.sort) : "排序"} ▾</button>`;
}
export function bindSortPicker(refresh) {
  const select = document.querySelector(".item-sort");
  if (select)
    select.onclick = () => {
      const [field, direction] = state.sort.split("-");
      popup(
        select,
        [
          {
            title: "排序依据",
            current: field,
            entries: [
              ["updatedAt", "更新时间"],
              ["createdAt", "创建时间"],
              ["name", "物品名称"],
              ["quantity", "物品数量"],
            ],
          },
          {
            title: "排序方式",
            current: direction,
            entries: [
              ["asc", "升序"],
              ["desc", "降序"],
            ],
          },
        ],
        (value) => {
          state.sort = ["asc", "desc"].includes(value) ? field + "-" + value : value + "-" + direction;
          refresh();
          document.querySelector(".item-sort")?.focus({ preventScroll: true });
          queueViewSave();
        },
      );
    };
}
