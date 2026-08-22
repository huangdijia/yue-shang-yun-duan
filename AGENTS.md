# AGENTS.md

本文件适用于仓库根目录及其所有子目录。

## 项目概览

“跃上云端”是一款移动端优先的单页 H5 跳跃游戏。项目使用 React + TypeScript 构建界面，Phaser 负责游戏循环、输入、动画和渲染，Vite 负责编译与开发服务，Vitest 负责单元测试。生产部署由 Cloudflare Worker 提供静态资源，并通过 OpenAI Sites 配置接入托管环境。

## 开发命令

```bash
npm ci
npm run dev
npm run typecheck
npm test
npm run build
```

- 本地开发地址为 `http://127.0.0.1:5187`。
- 提交前至少运行 `npm run typecheck` 和 `npm test`。
- 影响构建配置、资源路径或发布产物时，还要运行 `npm run build`。

## 代码结构与边界

- `src/game/GameScene.ts`：Phaser 场景、游戏阶段、输入、动画和世界推进。
- `src/game/logic.ts`：蓄力、轨迹、落点、计分和平台生成等纯逻辑。
- `src/game/bridge.ts`：React 与 Phaser 之间的命令/事件边界。
- `src/game/storage.ts`：最高分和静音设置的本地持久化。
- `src/ui/`：React HUD、遮罩层和游戏容器。
- `public/assets/`：运行时美术资源；`public/assets/source/` 保存源图。
- `artifacts/`：用于文档和人工验收的预览图，不是运行时依赖。
- `worker/index.ts`：生产环境静态资源 Worker 入口。
- `wrangler.jsonc` 和 `.openai/hosting.json`：Cloudflare/OpenAI Sites 托管配置。

保持以下设计约束：

- Phaser 管理游戏状态和运动逻辑，React 管理外围界面；不要在两侧复制同一套状态机。
- React/Phaser 通信统一经过 `GameBridge`，新增命令或事件时同步更新类型定义和订阅清理。
- 可计算规则优先写成 `src/game/logic.ts` 中无副作用的函数，并补充 Vitest 测试。
- 基准画布尺寸为 `390 × 844`；修改布局时同时检查窄屏触控和桌面预览。
- 运行时资源使用 `/assets/...` 绝对路径，并确认文件名大小写与 `public/assets/` 一致。
- `localStorage` 不可用时游戏仍应正常运行；存储读写必须保留容错行为。
- 保持 Worker 的 SPA fallback；修改 Vite、Worker 或托管配置后验证生产构建和前端路由回退。

## 编码与验证约定

- 延续现有 TypeScript、ES modules 和函数式 React 写法。
- 保持改动聚焦，不顺手重构无关代码或批量改写资源。
- 改动蓄力、轨迹、落点、计分或平台生成时，更新 `logic.test.ts`。
- 改动存储键、解析或降级行为时，更新 `storage.test.ts`，不要破坏已有版本化键。
- 涉及交互或视觉效果时，除自动化检查外，还要实际验证触屏/鼠标长按与空格键操作。

## 仓库安全

- 不提交 `.env`、`.env.*`、`.dev.vars*`、`*.local`、访问令牌、私钥或其他凭据。
- 不提交 `node_modules/`、`dist/`、`coverage/`、`.wrangler/` 和编辑器本地配置。
- 不覆盖或删除 `public/assets/source/` 中的源素材；新增加工版本时使用清晰、可追溯的文件名。
- 推送前先检查远端历史，禁止为普通文档或功能变更使用强制推送。
