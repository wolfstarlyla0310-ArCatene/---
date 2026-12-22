# 众声之城 · V4.2

## V4.2 国家战略与公共认知卡牌博弈

访问 http://127.0.0.1:5173/slg-v2.html ，或在项目首页选择「众声之城 V4.2」。沿用现有入口和 Netlify 构建配置。新版采用双方各 26 张牌（包含两张事实澄清）、开局 12 张、六排对阵、三场胜点、跨局手牌保留并于第二、第三局各补 3 张、公共事件减益及独立社会报告。

使用 npm ci 安装依赖后，运行 npm run dev。生产构建使用 npm run build，输出 dist。

详见 [V4.2 开发和验证说明](docs/slg-v42-implementation.md)。

## V1.0 六回合经营

`index.html` 是新版 SLG 游戏入口，沿用现有众声之城主菜单。开始游戏进入六回合国家战略经营，包含政府、媒体、互联网平台的等级升级、卡牌构筑、即时行动、持续项目及双重结局。通过任意本地静态 HTTP 服务访问页面，例如在项目根目录运行：

```powershell
node '今日无异议/node_modules/vite/bin/vite.js' --host 127.0.0.1 --port 5173
```

访问 `http://127.0.0.1:5173/`。进度保存在浏览器本地，可在开始游戏界面继续。SLG 配置、引擎及界面分别位于 `slg/config.mjs`、`slg/engine.mjs`、`slg/main.mjs` 与 `slg/style.css`。首轮验收和数值模拟见 `docs/slg-implementation.md`。

```powershell
node --test tests/slg.test.mjs
node tests/slg-sim.mjs 200
node tests/slg-reach.mjs 2000
```

## 旧塔防与互动叙事

`tower.html` 保留原塔防开发版，`editor.html` 为其可视化策划编辑器，旧互动叙事位于 `narrative-game.html`。
若修改旧塔防独立 JSON，使用本地静态 HTTP 服务打开 `tower.html` 和 `editor.html`。离线双击时读取 `config/defaults.js`，正式配置替换后可执行 `node sync-config.cjs` 重建离线配置。
编辑器支持草稿、导入、导出、测试以及图片数据 URI。导出的各 JSON 放入 config 目录。图片随 JSON 中的 data URI 迁移。正式游戏使用正式配置。
运行 node tests/combat.cjs 检查固定种子敌数、重复部署与没有输出防御时的失败。

## 众声之城主菜单（1920×1080）

- `menu.js`：菜单入口、文字、独立插画路径和统一 SVG 按钮组件。
- `menu.css`：色板、字号、按钮尺寸、间距、倾斜与动效参数。数值集中在文件开头，使用容器宽度单位等比例缩放。
- `assets/menu/`：原创独立城市、广播塔、印刷机、广播员、公众、新闻纸素材；`menu-atlas.png` 是源资产图集。基础几何、纹理、印刷网点由 CSS 绘制，纸张纹理复用 `assets/paper-stock.webp`。
- `config/text.zh-CN.json`：正式游戏名称。修改后执行 `node sync-config.cjs` 更新本地双击入口。
- `index.html`、`tower.html`：共用众声之城主菜单，分别进入 SLG 和旧塔防流程。
- 在 `tower.html` 入口，开始游戏进入当前已解锁的最高关卡简报，关卡选择允许回顾已解锁章节，资料图鉴展示原有单位图鉴。SLG 入口的关卡选择展示六个事件档案，图鉴展示 33 张 SLG 卡牌。游戏设置可保存音量及动效偏好，音频播放系统尚未接入。
- 浏览器测试记录：1920×1080、1600×900、1280×720 三种视口通过；所有六张插画加载正常；悬停、离开、点击压缩、四项实际入口、动效设置及进入战斗均通过。截图位于 `docs/menu-1920x1080.png` 等三个文件。原战斗模拟测试也通过。
- `tests/menu-browser.cjs`：基于 Chrome DevTools Protocol 的本地浏览器实测脚本，需要在独立测试浏览器中打开 index.html 并通过 9377 端口提供调试接口。
