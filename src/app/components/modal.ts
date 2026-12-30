import { getItem } from "../core/query.ts";
import { shallowRef, nextTick } from "vue";
export type DefinitionKind = "tag" | "attribute" | "system" | "category";
export type Panel =
  | { kind: "shortcuts" }
  | {
      kind: "definition";
      type: DefinitionKind;
      id: string | null;
      systemId?: string;
      parentId?: string;
      afterCreate?: (id: string) => void;
    }
  | { kind: "manager"; systemId?: string }
  | { kind: "detail"; item: Item }
  | {
      kind: "item";
      item?: Item;
      copy: boolean;
      systemId: string;
      categoryId: string;
    }
  | { kind: "batch"; op: string; items: Item[] }
  | { kind: "archive"; items: Item[]; editing: boolean }
  | {
      kind: "restore";
      items: Item[];
      finish: (
        categories: Record<string, string>,
        values: Record<string, Record<string, Value>>,
      ) => Promise<void>;
    }
  | { kind: "install"; instructions: string };
let seq = 0;
export const panels = shallowRef<
  { key: number; data: Panel; trigger: Element | null }[]
>([]);
export function openModal(data: Panel) {
  panels.value = [
    ...panels.value,
    { key: ++seq, data, trigger: document.activeElement },
  ];
}
export function closeModal() {
  const current = panels.value.at(-1);
  if (!current) return;
  panels.value = panels.value.slice(0, -1);
  nextTick(() => {
    if (current.trigger instanceof HTMLElement)
      current.trigger.focus({ preventScroll: true });
  });
}
export function openItemDetail(id: string) {
  const item = getItem(id);
  if (item) openModal({ kind: "detail", item });
}
