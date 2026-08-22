# 跃上云端

一款原创东方云海风格的移动端 H5 跳跃小游戏。长按蓄力，松手起跳，在莲花、鼓面、石台与云桥之间不断向上。

## 游戏截图

### 桌面端首页

![跃上云端桌面端首页](output/playwright/readme/desktop-home.png)

### 移动端状态

<p align="center">
  <img src="output/playwright/readme/mobile-charging.png" alt="移动端蓄力过程" width="45%" />
  <img src="output/playwright/readme/mobile-game-over.png" alt="移动端本局结束页面" width="45%" />
</p>

## 游戏特色

- 移动端优先的 `390 × 844` 竖屏画面，同时适配桌面浏览器。
- 支持触屏、鼠标和键盘，不需要安装客户端。
- 落点判定包含普通落地与“完美”落地，连续完美会逐步提高奖励。
- 随分数提升动态生成平台，并逐渐缩小容错空间。
- 使用 Web Audio 生成轻量音效，可随时静音。
- 最高分和静音设置仅保存在当前浏览器中。

## 操作方法

| 输入方式 | 蓄力 | 起跳 |
| --- | --- | --- |
| 触屏 | 按住游戏画面 | 松开手指 |
| 鼠标 | 按住鼠标主键 | 松开鼠标 |
| 键盘 | 按住空格键 | 松开空格键 |

蓄力越久，跳跃距离越远。普通落地获得 1 分；连续完美落地依次获得 2、4、6、8、10 分，单次奖励最高为 10 分。

## 技术栈

- React 19 + TypeScript
- Phaser 4
- Vite 8
- Vitest 4 + jsdom
- Cloudflare Workers + OpenAI Sites

React 负责 HUD、菜单和状态遮罩，Phaser 负责游戏循环、输入、动画与场景渲染，两者通过类型化的 `GameBridge` 通信。跳跃、落点、计分和平台生成被拆成纯函数，便于独立测试。

## 本地运行

环境要求：Node.js `^20.19.0` 或 `>=22.12.0`，以及 npm。

```bash
git clone https://github.com/huangdijia/yue-shang-yun-duan.git
cd yue-shang-yun-duan
npm ci
npm run dev
```

打开 `http://127.0.0.1:5187`。开发端口启用了严格检查；如果端口已被占用，Vite 会直接报错而不会自动切换到其他端口。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动本地开发服务器 |
| `npm run typecheck` | 执行 TypeScript 类型检查 |
| `npm test` | 单次运行全部单元测试 |
| `npm run test:watch` | 以监听模式运行测试 |
| `npm run build` | 类型检查并生成生产构建 |
| `npm run preview` | 在 `http://127.0.0.1:4187` 预览生产构建 |

完整验证流程：

```bash
npm run typecheck
npm test
npm run build
```

## 项目结构

```text
.
├── public/assets/        # 游戏运行时图片及源素材
├── src/
│   ├── game/             # Phaser 场景、游戏逻辑、音频与本地存储
│   ├── ui/               # React HUD、菜单和画布容器
│   ├── App.tsx           # React 应用状态与界面组装
│   └── styles.css        # 响应式布局和视觉样式
├── artifacts/            # README 与人工验收使用的预览图
├── worker/               # 生产环境静态资源 Worker
├── vite.config.ts
├── vitest.config.ts
└── wrangler.jsonc        # Cloudflare Worker 与 SPA 回退配置
```

更具体的协作和代码约束请参阅 [AGENTS.md](AGENTS.md)。

## 数据与隐私

游戏没有账号系统或业务后端 API。生产环境 Worker 仅提供静态资源和单页应用回退。最高分和静音设置通过版本化键写入 `localStorage`，不会由项目代码上传到网络；即使浏览器禁用本地存储，核心玩法仍可继续运行。
