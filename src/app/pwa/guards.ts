import { onScopeDispose } from "vue";
const guards = new Set<() => boolean>();
let operations = 0;
export function useUpdateGuard(busy: () => boolean) {
  guards.add(busy);
  onScopeDispose(() => guards.delete(busy));
}
export function busyUpdatingData() {
  return operations > 0 || Array.from(guards).some((test) => test());
}
export async function protectOperation<T>(task: () => Promise<T>) {
  operations++;
  try {
    return await task();
  } finally {
    operations--;
  }
}
