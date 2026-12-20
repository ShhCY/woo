type Ordered = { order: number };
interface Entity {
  id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
}
type Known<T> = { [K in keyof T as string extends K ? never : K]: T[K] };
type Inventory = Known<import("../schema").Data>;
type System = Inventory["systems"][number];
type Category = Inventory["categories"][number];
type Attribute = Inventory["attributeDefinitions"][number];
type TagDefinition = Inventory["tagDefinitions"][number];
type Item = Inventory["items"][number];
type Value = Inventory["itemAttributes"][number]["value"];
type Fields<T> = Omit<
  Known<T>,
  | "id"
  | "createdAt"
  | "updatedAt"
  | "archivedAt"
  | "deletedAt"
  | "archiveNote"
  | "archiveReason"
  | "sourceItemId"
>;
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
