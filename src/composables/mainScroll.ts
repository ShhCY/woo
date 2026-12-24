import { shallowRef } from "vue";

// App owns the scroll surface; routes and dialogs only use this shared ref.
export const mainScroll = shallowRef<HTMLElement>();
export function scrollMain(top = 0) {
  mainScroll.value?.scrollTo(0, top);
}
