import { popup } from "./menu.js";
import { ask } from "./feedback.js";
import { openItemDetail } from "./itemDetail.js";
import { getItem } from "../core/query.js";
import { archiveDialog } from "../forms/recordActions.js";
import { deleteItem } from "../services/item.js";
import { openItemModal } from "../forms/itemForm.js";
import { render } from "../view.js";
import { state } from "../state.js";

export function openMore(button, id) {
  popup(
    button,
    [
      {
        entries: [
          ["detail", "查看详情"],
          ["edit", "编辑"],
          ["copy", "复制"],
          ["archive", "归档"],
          ["delete", "删除"],
        ],
      },
    ],
    async (action) => {
      const item = getItem(id);
      if (!item) return;
      if (action === "detail") openItemDetail(id);
      if (action === "edit") openItemModal(null, null, id);
      if (action === "copy") openItemModal(null, null, null, id);
      if (action === "archive") archiveDialog([item]);
      if (
        action === "delete" &&
        (await ask(
          "移入回收站后可恢复，确定删除「" + item.name + "」吗？",
          "删除",
          true,
        ))
      ) {
        deleteItem(id);
        render();
      }
    },
  );
}
