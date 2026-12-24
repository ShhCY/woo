import { toast } from "vue-sonner";
import { shallowRef } from "vue";
export const question = shallowRef<{
  info?: { title: string; rows: [string, number][]; hint: string };
  message: string;
  action: string;
  danger: boolean;
  resolve: (ok: boolean) => void;
}>();
export function dismissQuestion() {
  const current = question.value;
  if (!current) return false;
  question.value = undefined;
  current.resolve(false);
  return true;
}
export function explain(
  title: string,
  message: string,
  rows: [string, number][],
  hint: string,
) {
  question.value = {
    message,
    action: "知道了",
    danger: false,
    info: { title, rows, hint },
    resolve: () => {},
  };
}
export function ask(message: string, action = "确认", danger = false) {
  return new Promise<boolean>((resolve) => {
    question.value = { message, action, danger, resolve };
  });
}
export function showToast(message: string, error = false) {
  if (error) toast.error(message, { duration: Infinity, closeButton: true });
  else toast.success(message, { duration: 2200 });
}
export function reportError(message: string) {
  showToast(message, true);
}
