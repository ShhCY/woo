import { ref, shallowRef } from "vue";
export const question = shallowRef<{
  message: string;
  action: string;
  danger: boolean;
  resolve: (ok: boolean) => void;
}>();
export function ask(message: string, action = "确认", danger = false) {
  return new Promise<boolean>((resolve) => {
    question.value = { message, action, danger, resolve };
  });
}
export const notice = ref(""),
  failed = ref(false);
let timer: ReturnType<typeof setTimeout>;
export function showToast(message: string, error = false) {
  clearTimeout(timer);
  notice.value = message;
  failed.value = error;
  if (!error) timer = setTimeout(() => (notice.value = ""), 2200);
}
export function reportError(message: string) {
  showToast(message, true);
}
