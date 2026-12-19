import { shallowRef, ref, type Component } from "vue";
export const page = shallowRef<Component>();
export const revision = ref(0);
// 业务提交后刷新当前快照。筛选、选择等局部交互由页面自身更新。
export function showPage(component: Component) {
  page.value = component;
  revision.value++;
}
