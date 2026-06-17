# stealth — 让 headless Playwright 通过反爬检测

无依赖（不装任何 npm 包）的反检测封装。在 **headless** 模式下让 Chromium
通过 [bot.sannysoft.com](https://bot.sannysoft.com/) 的全部检测项，并可像普通
Playwright 一样操作网页（点击、填表单、读取内容等）。

## 目录结构

```
stealth/
├── extra.js              # 入口封装：干净的启动配置 + 一键应用所有反检测脚本
├── run-sannysoft.js      # 自检：headless 打开 sannysoft，输出通过/不过，并截图
├── demo-control.js       # 示例：填表单 / 点按钮 / 读取值（证明能正常操作网页）
└── evasions/             # 各个反检测脚本（页面加载前注入）
    ├── navigator.webdriver.js          # 隐藏 navigator.webdriver
    ├── navigator.deviceMemory.js       # deviceMemory → 8（修 CHR_MEMORY）
    ├── navigator.hardwareConcurrency.js
    └── webgl.vendor.js                 # 伪造 WebGL renderer，去掉 SwiftShader
```

## 前置条件

- Node.js（已验证 v24）
- 本地**没有**装 `playwright`，借用全局 `@playwright/cli` 自带的那份，所以运行时要
  指定 `NODE_PATH`（见下）。
- 已安装完整 Chromium（脚本用 `channel:'chromium'` 的新版 headless，本机
  `~/.cache/ms-playwright/chromium-1226` 已满足）。

## 运行命令

命令由三部分组成，缺一不可：

```bash
cd /home/jhzx/geym/demo/playwright

env -u HTTP_PROXY -u HTTPS_PROXY -u http_proxy -u https_proxy \
  NODE_PATH=/home/jhzx/.nvm/versions/node/v24.16.0/lib/node_modules/@playwright/cli/node_modules \
  node stealth/run-sannysoft.js
```

| 部分 | 作用 |
|---|---|
| `env -u HTTP_PROXY -u HTTPS_PROXY -u http_proxy -u https_proxy` | 去掉代理变量，否则浏览器 `ERR_CONNECTION_RESET` |
| `NODE_PATH=.../@playwright/cli/node_modules` | 让 `require('playwright')` 找到全局那份 |
| `node stealth/xxx.js` | 要跑的脚本 |

**输出**：一行 JSON（`total` / `passed` / `failed`），并生成 `sannysoft-stealth.png`。
当前结果：**31 项全过，0 不合格**。

跑示例脚本同理：

```bash
env -u HTTP_PROXY -u HTTPS_PROXY -u http_proxy -u https_proxy \
  NODE_PATH=/home/jhzx/.nvm/versions/node/v24.16.0/lib/node_modules/@playwright/cli/node_modules \
  node stealth/demo-control.js
```

## 在你自己的脚本里用

核心就一个函数 `launchStealthContext`，它帮你建好已注入反检测的 context：

```js
const { chromium } = require('playwright');
const { launchStealthContext } = require('./stealth/extra.js'); // 注意相对路径

(async () => {
  const { browser, context } = await launchStealthContext(chromium);
  const page = await context.newPage();   // 该 context 下所有页面都带 stealth

  await page.goto('http://你的目标站');
  await page.fill('input[name="user"]:visible', 'zxadmin');
  await page.click('text=登录');
  // ... 你的操作 ...

  await browser.close();
})();
```

运行时同样要带 `env -u ...` 和 `NODE_PATH=...` 前缀。

### 常用操作 API

```js
await page.click(sel)                            // 点击
await page.fill(sel, '值')                       // 填表单
await page.locator(sel).inputValue()             // 读输入框值
await page.locator(sel).innerText()              // 读文本
await page.selectOption(sel, '值')               // 下拉选择
await page.getByRole('button', { name: '登录' }).click()
await page.waitForSelector(sel)                  // 等元素出现
await page.evaluate(() => document.title)        // 在页面里执行 JS
```

## 常见坑

- **selector 命中多个元素**（strict mode violation）：页面常有隐藏的第二个表单
  （如账号登录 + 手机登录）。给选择器加 `:visible`，例如
  `input[placeholder="请输入用户名"]:visible`。
- **截图卡住**：`page.screenshot()` 会一直等 `document.fonts.ready`，部分页面字体
  在 headless 下永不 settle。脚本里改用原始 CDP `Page.captureScreenshot` 截图，
  绕过字体等待。
- **必须用新版 headless**：`extra.js` 里用 `channel:'chromium'`，它本身就接近真实
  Chrome（自带 window.chrome、plugins、permissions 等），反检测脚本只补 UA、
  WebGL renderer、deviceMemory 这几项。

## 调整配置

打开 `extra.js`：

- `CLEAN_UA` — 伪装的 User-Agent（不含 `Headless`）。
- `EVASIONS` — 反检测项列表及参数（deviceMemory、WebGL vendor/renderer 等）。
- `launchOptions` — 启动参数（headless、channel、args）。
- `contextOptions` — UA、语言、视口等。
