import { current } from "../core/lifecycle.js";
import { db } from "../core/database.js";

export function itemCount(systemId) {
  return db.items.filter(current).filter((x) => !systemId || x.systemId === systemId).length;
}
export function totalQuantity(systemId) {
  return db.items
    .filter(current)
    .filter((x) => !systemId || x.systemId === systemId)
    .reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}
export function statusCount(status, systemId) {
  return db.items.filter(current).filter((x) => x.status === status && (!systemId || x.systemId === systemId))
    .length;
}
