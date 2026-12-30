import { expect, it, vi } from "vitest";
import { toast } from "vue-sonner";
import { showToast, reportError } from "../../src/app/components/feedback";
vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
it("短暂错误自动关闭，需处理的风险可手动关闭，更新复用 ID", () => {
  reportError("重试");
  expect(toast.error).toHaveBeenCalledWith(
    "重试",
    expect.objectContaining({ duration: 5000, closeButton: false }),
  );
  reportError("请核对库存", true);
  expect(toast.error).toHaveBeenCalledWith(
    "请核对库存",
    expect.objectContaining({ duration: Infinity, closeButton: true }),
  );
  showToast("已更新", "success", "woo-update");
  expect(toast.success).toHaveBeenCalledWith(
    "已更新",
    expect.objectContaining({ duration: 3000, id: "woo-update" }),
  );
});
