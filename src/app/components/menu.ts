import { shallowRef } from "vue";
import { STATUS } from "../config.ts";
interface Group {
  title?: string;
  current?: string | number;
  entries: [string, string][];
  status?: boolean;
}
interface Tree {
  categories: Category[];
  selected: string;
  empty?: string;
}
export const menu = shallowRef<{
  tree?: Tree;
  anchor: HTMLElement;
  groups: Group[];
  choose: (value: string) => void;
}>();
export function dismissPopup(restore = false) {
  const anchor = menu.value?.anchor;
  menu.value = undefined;
  anchor?.setAttribute("aria-expanded", "false");
  if (restore) anchor?.focus({ preventScroll: true });
}
export function popup(
  anchor: EventTarget | null,
  groups: Group[],
  choose: (value: string) => void,
  tree?: Tree,
) {
  const same = menu.value?.anchor === anchor;
  dismissPopup();
  if (same || !(anchor instanceof HTMLElement)) return;
  anchor.setAttribute("aria-expanded", "true");
  menu.value = { anchor, groups, choose, tree };
}
export const statusChoices: [string, string][] = [0, 4, 1, 3, 2].map((id) => [
  String(id),
  STATUS[id].name,
]);
export function statusPopup(
  anchor: EventTarget | null,
  current: number,
  choose: (value: number) => void,
) {
  popup(anchor, [{ entries: statusChoices, current, status: true }], (v) =>
    choose(Number(v)),
  );
}
