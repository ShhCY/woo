import { onScopeDispose } from "vue";
type GuardReason = "draft" | "selection" | "operation";
const guards = new Map<() => boolean, GuardReason>();
let operations = 0;
export function useUpdateGuard(
  busy: () => boolean,
  reason: GuardReason = "operation",
) {
  guards.set(busy, reason);
  onScopeDispose(() => guards.delete(busy));
}
export function protectedReason() {
  if (operations > 0) return "operation";
  for (const [busy, reason] of guards) if (busy()) return reason;
}
export async function protectOperation<T>(task: () => Promise<T>) {
  operations++;
  try {
    return await task();
  } finally {
    operations--;
  }
}
