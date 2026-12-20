# 东西 Woo

ShhCY 的个人物品管理 PWA。支持系统、分类、标签、动态属性、归档、回收站、本地备份和手动 Supabase 同步。

## 数据与同步

仅使用 Woo 的 V2 库存和备份。旧应用的存储不会自动导入或清理。使用 Supabase 时在 SQL Editor 执行云端同步页面的初始化 SQL，仅配置 woo_inventory_data。连接已有 Woo 数据库无需重新建表。首次上传前核对目标命名空间及本机库存。

## 开发

应用、构建配置和测试使用 TypeScript，Vue 单文件组件使用 `<script setup lang="ts">`。运行 npm run typecheck 检查全部源码，npm run lint 检查格式和规则。src/app/ 存放业务模块，src/dialogs/ 存放表单与弹窗，src/pages/ 存放路由页面。

使用 Node.js 24，执行 npm ci，再运行 npx vite，访问开发服务器的 /woo/。生产构建使用 npm run build。请通过 HTTPS 或 localhost 使用 PWA。

非主分支可在 Actions 手动运行 Woo 进行验证。正式地址为 https://shhcy.github.io/woo/ 。由 main 分支通过 GitHub Actions 发布 dist。

[架构](docs/项目架构.md) · [界面](docs/UI设计规范.md) · [数据模型](docs/数据模型.md) · [安全](docs/数据安全规范.md) · [协作](AGENTS.md) · [更新](CHANGELOG.md)
