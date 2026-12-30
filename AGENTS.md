# 东西 Woo

本地优先的个人物品管理 PWA，支持离线使用和手动 Supabase 同步。

## 技术架构

- Vue 3、严格 TypeScript、Pinia、Vue Router、Vite。保持 `allowJs: false`，库存类型从 [Zod 模型](src/schema.ts) 推导。
- 页面和弹窗管理交互与草稿，服务处理业务，仓库封装存储。基础控件不引用业务模块。
- 发布路径、PWA 标识与作用域固定为 `/woo/`。应用版本与数据版本独立。

## 开发约定

- 统一风格。如无必要，勿增实体。相同操作共用组件、行为与文案。
- 优先复用已有能力和成熟的组件、工具及解决方案。先查项目，再查 shadcn-vue、Reka UI、VueUse 和 Lucide。保留许可。
- 页面样式随组件维护。触控、键盘、窄屏和焦点恢复一起验收。
- 草稿与选择接入 `useUpdateGuard`，异步变更接入 `protectOperation`。禁止用清空站点数据解决更新或冲突。
- 只用隔离环境、虚构库存和模拟同步服务测试。报告实际覆盖范围。
- 规则变更同步更新对应文档。`docs/` 只保留现行规范，历史写入 [CHANGELOG](CHANGELOG.md)。

## 业务规则

- 保持 V2 模型、存储键和库存原文。通过 `await withInventoryWrite(...)` 提交同步变更，避免把确认框或网络请求放进锁内。备份或写入失败时保留原库存。
- 物品可直接属于系统。跨系统移动即使两边都未分类，也要验证目标属性。归档和回收站不自动清理。

## 常用命令

Node.js 24。首次运行执行 `npm ci` 和 `npx playwright install --with-deps chromium webkit`。样式专项使用 `npm run check:ui`。发布前依次执行：

```sh
npm run typecheck
npm run lint
npm run build
npm test
npm run test:e2e
git diff --check
```

## 相关文档

- 运行和配置见 [README](README.md)，模块、更新与发布见[项目架构](docs/项目架构.md)。
- 布局、交互与验收见 [UI 设计规范](docs/UI设计规范.md)，选型与复用见[组件使用规范](docs/组件使用规范.md)。
- 字段和生命周期见[数据模型](docs/数据模型.md)，读写、备份、恢复和同步见[数据安全规范](docs/数据安全规范.md)。
