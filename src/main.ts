import { routes } from "./routes";
import { createApp } from "vue";
import { pinia } from "./pinia";
import { scrollMain } from "./composables/mainScroll";

import "./shell.css";

async function boot() {
  const { default: App } = await import("./App.vue");
  const app = createApp(App).use(pinia).use(routes);
  await routes.isReady();
  const { initNavigation } = await import("./app/router");
  const scroll = await initNavigation();
  app.mount("#woo");
  await import("./app/main.ts");
  let top = scroll;
  try {
    const key = "woo_update_scroll";
    const saved = JSON.parse(sessionStorage.getItem(key) || "null");
    sessionStorage.removeItem(key);
    if (saved?.url === location.href && Number.isFinite(saved.top))
      top = saved.top;
  } catch {
    /* Storage may be disabled. */
  }
  scrollMain(top);
}
boot().catch((error) => {
  document.body.textContent = "启动失败，已保留原数据。" + error.message;
});
