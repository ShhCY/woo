import { createSharedComposable, useEventListener } from "@vueuse/core";
import { shallowRef } from "vue";

// Only a real Tab traversal may open a tooltip on focus. Dialog autofocus
// and focus restoration can also match :focus-visible.
export const useTooltipIntent = createSharedComposable(() => {
  const active = shallowRef<symbol>();
  let tab = false;
  let allowed = false;
  function dismiss() {
    tab = false;
    allowed = false;
    active.value = undefined;
  }
  useEventListener(
    document,
    "keydown",
    (event) => {
      if (event.key === "Escape" || event.key === "Tab") dismiss();
      tab = event.key === "Tab";
    },
    true,
  );
  useEventListener(
    document,
    "keyup",
    () => {
      tab = false;
    },
    true,
  );
  useEventListener(
    document,
    "focus",
    () => {
      allowed = tab;
      tab = false;
    },
    true,
  );
  useEventListener(
    document,
    "pointermove",
    (event) => {
      allowed = event.pointerType === "mouse" && !event.buttons;
    },
    true,
  );
  useEventListener(document, "pointerdown", dismiss, true);
  useEventListener(window, "blur", dismiss);
  return { active, canOpen: () => allowed };
});
