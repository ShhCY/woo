import { expect, it } from "vitest";
import { effectScope } from "vue";
import {
  protectedReason,
  protectOperation,
  useUpdateGuard,
} from "../../src/app/pwa/guards";

it("更新保护区分草稿、选择和异步写入，操作失败或组件卸载后释放", async () => {
  const scope = effectScope();
  let dirty = true;
  scope.run(() => {
    useUpdateGuard(() => dirty, "draft");
    useUpdateGuard(() => true, "selection");
  });
  expect(protectedReason()).toBe("draft");
  dirty = false;
  expect(protectedReason()).toBe("selection");
  await expect(
    protectOperation(async () => {
      expect(protectedReason()).toBe("operation");
      throw Error("写入失败");
    }),
  ).rejects.toThrow("写入失败");
  expect(protectedReason()).toBe("selection");
  scope.stop();
  expect(protectedReason()).toBeUndefined();
});
