import { popup } from "./menu.js";
import { STATUS } from "../config.js";

export function statusHTML(status) {
  const info = STATUS[status] || STATUS[0];
  return info.className ? `<span class="status ${info.className}">${info.name}</span>` : "";
}
export const statusChoices = [0, 4, 1, 3, 2].map((id) => [String(id), STATUS[id].name]);
export function statusPopup(anchor, current, choose) {
  popup(anchor, [{ entries: statusChoices, current, renderLabel: statusHTML }], (value) =>
    choose(Number(value)),
  );
}
