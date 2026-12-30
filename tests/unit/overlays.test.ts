import { describe, expect, it } from "vitest";
import { effectScope, ref } from "vue";
import {
  dismissTopOverlay,
  hasOverlay,
  useBackDismiss,
} from "../../src/composables/useBackDismiss";

describe("弹层返回", () => {
  it("先关闭最后打开的弹层，销毁时清理回调", () => {
    const scope = effectScope();
    scope.run(() => {
      const parent = ref(true);
      const child = ref(false);
      useBackDismiss(parent, () => {
        parent.value = false;
      });
      useBackDismiss(child, () => {
        child.value = false;
      });
      child.value = true;
      expect(dismissTopOverlay()).toBe(true);
      expect(child.value).toBe(false);
      expect(parent.value).toBe(true);
      expect(dismissTopOverlay()).toBe(true);
      expect(hasOverlay()).toBe(false);
      parent.value = true;
    });
    scope.stop();
    expect(hasOverlay()).toBe(false);
    expect(dismissTopOverlay()).toBe(false);
  });
});
