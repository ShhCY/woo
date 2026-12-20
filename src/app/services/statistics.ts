import { current } from "../core/lifecycle.ts";
import { db } from "../core/database.ts";

export function itemCount(systemId: string | null = null) {
  return db.items
    .filter(current)
    .filter((x) => !systemId || x.systemId === systemId).length;
}
export function totalQuantity(systemId: string | null = null) {
  return db.items
    .filter(current)
    .filter((x) => !systemId || x.systemId === systemId)
    .reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}
export function statusCount(status: number, systemId: string | null = null) {
  return db.items
    .filter(current)
    .filter(
      (x) => x.status === status && (!systemId || x.systemId === systemId),
    ).length;
}
