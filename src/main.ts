import { migrateStorage } from "./migration";
async function boot() {
  await migrateStorage(localStorage);
  await import("../js/main.js");
}
boot().catch((error) => {
  document.body.textContent = "启动失败，已保留原数据。" + error.message;
});
