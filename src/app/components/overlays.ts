import { onScopeDispose, watch, type WatchSource } from "vue";

type Dismiss = () => void;
const stack: Dismiss[] = [];

// Store dismiss callbacks in open order; browser Back does not depend on CSS.
export function useBackDismiss(open: WatchSource<boolean>, dismiss: Dismiss) {
  function unregister() {
    const index = stack.lastIndexOf(dismiss);
    if (index >= 0) stack.splice(index, 1);
  }
  watch(
    open,
    (active) => {
      unregister();
      if (active) stack.push(dismiss);
    },
    { immediate: true, flush: "sync" },
  );
  onScopeDispose(unregister);
}

export function dismissTopOverlay() {
  const dismiss = stack.at(-1);
  if (!dismiss) return false;
  dismiss();
  return true;
}

export function hasOverlay() {
  return stack.length > 0;
}
