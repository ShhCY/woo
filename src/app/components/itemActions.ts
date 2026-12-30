import { withInventoryWrite } from "../core/database.ts";
import { popup } from "./menu.ts";
import { ask } from "./feedback.ts";
import { openItemDetail } from "./modal.ts";
import { getItem } from "../core/query.ts";
import { archiveDialog } from "../forms/recordActions.ts";
import { deleteItem } from "../services/item.ts";
import { openItemModal } from "../forms/itemForm.ts";

export function openMore(button: EventTarget | null, id: string) {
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
        (await ask("删除「" + item.name + "」？可从回收站恢复。", "删除", true))
      ) {
        await withInventoryWrite(() => deleteItem(id));
      }
    },
  );
}
