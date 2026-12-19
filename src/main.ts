import { routes } from "./routes";
import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import "./shell.css";
import { migrateStorage } from "./migration";
async function boot() {
  await migrateStorage(localStorage);
  const app = createApp(App).use(createPinia()).use(routes);
  await routes.isReady();
  app.mount("#woo");
  await import("../js/main.js");
}
boot().catch((error) => {
  document.body.textContent = "启动失败，已保留原数据。" + error.message;
});
