import { routes } from "./routes";
import { createApp } from "vue";
import { createPinia } from "pinia";

import "./shell.css";
import { migrateStorage } from "./migration";
async function boot() {
  await migrateStorage(localStorage);
  const { default: App } = await import("./App.vue");
  const app = createApp(App).use(createPinia()).use(routes);
  await routes.isReady();
  app.mount("#woo");
  await import("../js/main.js");
}
boot().catch((error) => {
  document.body.textContent = "启动失败，已保留原数据。" + error.message;
});
