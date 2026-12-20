type Ordered = { order: number };
interface Entity {
  id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
}
interface System extends Entity, Ordered {
  description: string;
}
interface Category extends System {
  systemId: string;
  parentId: string | null;
}
interface Attribute extends System {
  systemId: string | null;
  categoryId: string | null;
  required: boolean;
  dataType: string;
  options: string[] | null;
}
interface TagDefinition extends Entity {
  color: string;
}
interface Item extends Entity {
  systemId: string;
  categoryId: string;
  description: string;
  avatar?: string;
  status: number;
  quantity: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  archivedAt: string | null;
  archiveReason: string | null;
  archiveNote: string | null;
  sourceItemId: string | null;
}
type Value = string | string[] | number | boolean | null;
type Fields<T> = Omit<
  T,
  | "id"
  | "createdAt"
  | "updatedAt"
  | "archivedAt"
  | "deletedAt"
  | "archiveNote"
  | "archiveReason"
  | "sourceItemId"
>;
interface Inventory {
  version: 2;
  systems: System[];
  categories: Category[];
  attributeDefinitions: Attribute[];
  tagDefinitions: TagDefinition[];
  items: Item[];
  itemTags: { itemId: string; tagId: string }[];
  itemAttributes: {
    id: string;
    itemId: string;
    attributeId: string;
    value: Value;
  }[];
}
type Collection = Exclude<keyof Inventory, "version">;
interface Backup {
  id: string;
  kind: "manual" | "daily" | "safety";
  reason: string;
  time: number;
  raw: string;
}
interface Config {
  url?: string;
  key?: string;
  data_namespace?: string;
}
interface Meta {
  updatedAt?: string;
  syncedAt?: string;
  direction?: string;
}
type Remote =
  | { exists: true; data: Inventory; updatedAt: string }
  | { exists: false; data: null; updatedAt: null };
