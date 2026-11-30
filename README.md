<p align="center">
  <img src="public/logo.png" width="96" alt="JunYue SEO Logo" />
</p>

<h1 align="center">JunYue SEO</h1>

<p align="center">
  面向独立站与内容团队的 SEO / GEO 桌面诊断工具
</p>

<p align="center">
  扫描公开网页 · 输出可执行优化建议 · 对比 Google Trends 与百度指数 · 本地保存报告
</p>

---

## 项目简介

JunYue SEO 是君越 CMS 生态中的 Windows 桌面工具，用于检查公开网页的 SEO 基础、内容质量、抓取收录、社交分享以及生成式 AI 搜索（GEO）就绪度。

与只给分数的在线检测器不同，JunYue SEO 会：

- 指出具体问题、影响说明与优化动作；
- 同时输出 SEO 与 GEO 两套评分；
- 检查 `robots.txt`、`sitemap.xml`、`llms.txt` 与 AI 爬虫许可；
- 支持真实关键词趋势数据；
- 将报告导出为 HTML 或 JSON；
- 复用 JunYue CMS 账号，注册后自动创建独立租户。

> 当前源码版本：`1.2.0`<br>
> 当前发布平台：Windows x64<br>
> 默认 CMS 接口：`https://www.junyuehub.com/api`

## 界面预览

### 页面诊断

![JunYue SEO 页面诊断](docs/images/dashboard.png)

### 关键词趋势

![JunYue SEO 关键词趋势](docs/images/keyword-trends.png)

## 功能总览

| 模块 | 能力 |
| --- | --- |
| CMS 账号 | 登录、注册、自动建立会话、令牌加密保存 |
| 页面诊断 | 技术基础、内容质量、社交分享、抓取收录、性能体验检查 |
| GEO 检查 | 答案前置、问题结构、作者与时效、实体 Schema、引用、AI 爬虫、`llms.txt` |
| 关键词趋势 | Google Trends 时间序列、百度指数近 30 天摘要 |
| 历史报告 | 本机保存最近 20 份报告，支持搜索、打开、删除与清空 |
| 报告导出 | 导出独立 HTML 报告或原始 JSON 数据 |
| 建站优化 | 服务介绍与官网咨询入口，不预设价格、交期或承诺 |
| 数据源设置 | 配置 SerpApi 与 APiHz 凭据，使用系统安全存储加密 |

## 工作流程

1. 使用 JunYue CMS 账号登录，或直接创建新站点。
2. 在“页面诊断”中输入公开 HTTP/HTTPS 网址。
3. 查看 SEO 与 GEO 评分、问题表格和完整诊断详情。
4. 按建议优化页面，再重新扫描对比结果。
5. 在“关键词趋势”中配置数据源并对比关键词。
6. 导出 HTML 报告用于交付，或导出 JSON 用于归档。

## 安装与使用

### 方式一：安装版

从 [JunYueHub 官网](https://www.junyuehub.com) 获取 Windows 安装包，双击运行安装程序。

本地构建后的安装包位于：

```text
release/JunYue SEO-1.2.0-x64.exe
```

`release/` 是构建产物目录，不随源码提交。

### 方式二：免安装目录

执行：

```bash
npm run dist:dir
```

构建完成后运行：

```text
release/win-unpacked/JunYue SEO.exe
```

### 系统要求

- Windows 10 / 11 x64；
- 可访问 JunYue CMS 与目标网站；
- 页面扫描需要联网；
- 关键词趋势需要自行配置对应数据源；
- 建议使用当前主版本的 Windows 安全更新。

> 当前安装包未配置代码签名证书。Windows SmartScreen 可能对未签名程序给出提示，请仅运行来源可信的构建产物。

## 账号与注册

JunYue SEO 不维护独立账号体系，直接使用 JunYue CMS 账号。

### 登录

使用已有 CMS 用户名和密码登录。登录成功后，工具会保存加密会话，并在后续启动时自动恢复。

### 注册

在登录页点击“创建站点”，填写：

- 企业名称：必填，最长 100 个字符；
- 用户名：8–20 位，字母开头，必须包含数字，仅限字母和数字；
- 密码：8–50 位，必须包含大写字母、小写字母、数字和特殊字符；
- 确认密码：必须与密码一致；
- 邮箱、手机号：选填；
- 服务协议与隐私政策：必须同意。

注册成功后会创建独立 CMS 租户，并直接进入 SEO 工作空间，无需再次登录。

## 页面诊断说明

### SEO 检查范围

- HTTP 状态码与重定向链；
- Title、Meta Description、Canonical；
- H1、标题层级、正文长度；
- 图片数量与 Alt 缺失；
- Open Graph、Twitter Card；
- JSON-LD 结构化数据；
- `robots.txt` 与索引许可；
- `sitemap.xml`；
- 页面响应时间与 HTML 体积；
- 内链、外链与内容结构。

### GEO 检查范围

GEO（Generative Engine Optimization）用于评估页面被生成式搜索理解、摘录和引用的基础条件，包括：

- 是否在首段给出直接答案；
- 是否使用问题式标题；
- 是否具备作者、发布时间与修改时间；
- 是否包含列表、表格和引用来源；
- 是否提供有效的实体 Schema；
- 是否允许 AI 搜索、训练或接地爬虫访问；
- 是否提供可选的 `llms.txt`。

> GEO 评分是启发式检查结果，不代表实际 AI 排名、引用率或流量。

### 扫描安全限制

为防止工具被用于访问本机或内网服务，扫描器默认：

- 仅允许 HTTP/HTTPS；
- 仅允许常见公开端口；
- 拦截localhost、`.local`、`.internal` 等本地域名；
- 校验 DNS 解析结果，拒绝私有、保留与回环 IP；
- 固定解析后的公网 IP，降低 DNS 重绑定风险；
- 最多跟随 5 次重定向；
- 默认响应体上限 3 MB；
- 默认请求超时 15 秒。

因此，未发布到公网的本地开发站不能直接扫描。

## 关键词趋势

### Google Trends

通过 SerpApi 的 Google Trends 接口获取数据，支持：

- 最多 5 个关键词对比；
- 全球或指定国家/地区；
- 最近 1 个月、3 个月、12 个月或 5 年；
- 时间序列曲线与对比热度。

需要在“数据源设置”中填写 SerpApi 密钥。SerpApi 为第三方服务，调用会产生相应配额或费用。

### 百度指数

通过 APiHz 合规第三方接口获取近 30 天摘要，包括：

- 全网日均指数；
- PC 日均指数；
- 移动日均指数；
- 同比与环比。

百度指数官方暂未提供开放 API，因此本工具**不抓取登录 Cookie、不反向工程网页接口，也不伪造走势曲线**。未配置数据源时不会发起请求。

## 数据存储与隐私

| 数据 | 保存位置 | 说明 |
| --- | --- | --- |
| CMS 登录令牌 | Electron `userData/auth.json` | 使用 `safeStorage` 加密 |
| SerpApi / APiHz 凭据 | Electron `userData/settings.json` | 使用 `safeStorage` 加密 |
| 历史报告 | 渲染进程 `localStorage` | 仅保留最近 20 份，不上传服务器 |
| 主题设置 | 渲染进程 `localStorage` | 保存浅色/深色偏好 |

页面扫描只会访问用户输入的公网地址及其公开资源。关键词仅发送到用户选择并配置的第三方数据源。

## 本地开发

### 环境要求

- Node.js `>= 22.12`；
- npm；
- Windows 10 / 11（运行 Electron 与构建 Windows 安装包时）；
- 首次安装依赖需要联网。

### 安装依赖

```bash
npm ci
```

### 启动开发环境

```bash
npm run dev
```

该命令会同时启动：

- Vite 渲染进程开发服务器；
- Electron 主进程；
- 自动编译主进程 TypeScript；
- 等待渲染服务器就绪后打开桌面窗口。

默认渲染地址为 `http://127.0.0.1:5173`。

> 浏览器预览只能查看界面，无法登录、注册、扫描、查询趋势、保存密钥或导出报告。完整功能需要运行 Electron 桌面版。

### 仅启动前端预览

```bash
npm run dev:renderer
```

### 自定义 CMS 接口

默认连接生产 CMS：

```text
https://www.junyuehub.com/api
```

开发时可通过环境变量覆盖。Windows PowerShell 示例：

```powershell
$env:JUNYUE_CMS_API_URL = "http://127.0.0.1:8080/api"
npm run dev
```

除本机开发地址外，CMS 接口必须使用 HTTPS，避免令牌与密码以明文传输。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动 Electron + Vite 开发环境 |
| `npm run dev:renderer` | 仅启动前端预览 |
| `npm test` | 运行 Vitest 测试 |
| `npm run test:watch` | 监听模式运行测试 |
| `npm run test:coverage` | 生成测试覆盖率 |
| `npm run lint` | TypeScript 类型检查 |
| `npm run build` | 构建前端与 Electron 主进程 |
| `npm run start` | 启动已构建的 Electron 应用 |
| `npm run dist` | 构建 Windows NSIS 安装包 |
| `npm run dist:dir` | 构建 Windows 免安装目录 |

运行 `npm run start` 前需要先执行 `npm run build`。

## 构建与发布

### 构建安装包

```bash
npm ci
npm test
npm run lint
npm run dist
```

产物：

```text
release/JunYue SEO-1.2.0-x64.exe
release/JunYue SEO-1.2.0-x64.exe.blockmap
release/win-unpacked/
```

### 构建配置

打包配置位于 `electron-builder.yml`：

- 产品名：`JunYue SEO`；
- 应用 ID：`cn.junyue.seo`；
- 目标平台：Windows x64；
- 安装器：NSIS；
- 输出目录：`release/`；
- 支持选择安装目录；
- 创建桌面与开始菜单快捷方式；
- 应用代码打包为 ASAR。

修改版本号时，请同步更新：

- `package.json` 中的 `version`；
- 需要展示版本号的界面或文档；
- 发布安装包文件名与下载页信息。

## 配置项

### CMS 接口

| 配置 | 默认值 | 说明 |
| --- | --- | --- |
| `JUNYUE_CMS_API_URL` | `https://www.junyuehub.com/api` | CMS API 基础地址 |

### 开发服务器

| 配置 | 默认值 | 说明 |
| --- | --- | --- |
| `VITE_DEV_SERVER_URL` | `http://127.0.0.1:5173` | 主进程等待的渲染服务器地址 |
| `ELECTRON_RENDERER_URL` | 由启动脚本设置 | Electron 加载的开发页面地址 |

### 数据源凭据

数据源凭据在桌面端“数据源设置”中填写，不通过环境变量或源码保存：

- `serpApiKey`：SerpApi 密钥；
- `baiduId`：APiHz 用户 ID；
- `baiduKey`：APiHz 通讯密钥。

## 目录结构

```text
admin-seo/
├─ docs/
│  └─ images/               # README 截图与架构图
├─ electron/                # Electron 主进程
│  ├─ auth.ts               # CMS 登录、注册与安全会话
│  ├─ crawl-files.ts        # robots.txt、sitemap、llms.txt
│  ├─ main.ts               # 应用入口与 IPC
│  ├─ network.ts            # 公网地址校验与安全请求
│  ├─ parser.ts             # HTML 与元数据解析
│  ├─ preload.cjs           # 受限渲染进程 API
│  ├─ report-export.ts      # HTML / JSON 报告导出
│  ├─ rules.ts              # SEO 与 GEO 评分规则
│  ├─ scanner.ts            # 页面扫描编排
│  ├─ settings.ts           # 数据源凭据安全存储
│  └─ trends.ts             # Google Trends / 百度指数
├─ public/                  # Logo 与静态资源
├─ scripts/                 # Electron 开发启动脚本
├─ shared/                  # 前后端共享类型与注册校验
├─ src/
│  ├─ components/           # 布局、报告表格与通用组件
│  ├─ lib/                  # 桌面 API、历史记录等前端能力
│  ├─ pages/                # 登录、诊断、趋势、历史、建站优化、设置
│  └─ test/                 # 测试数据
├─ build/                   # Windows 打包图标
├─ release/                 # 构建产物，不随源码提交
├─ electron-builder.yml     # electron-builder 配置
├─ package.json
├─ tailwind.config.ts
├─ vite.config.ts
└─ vitest.config.ts
```

## 架构说明

![JunYue SEO 桌面端架构](docs/images/architecture.svg)

React 界面只通过 Preload 暴露的受限 API 与主进程通信。扫描、认证、趋势查询和报告导出都在 Electron 主进程完成，敏感凭据不会以明文形式交给渲染进程持久化。

## 安全设计

- 所有 IPC 调用校验发送窗口，只接受可信渲染进程；
- CMS Token 与数据源密钥使用 Electron `safeStorage` 加密；
- CMS 接口默认强制 HTTPS；
- 页面扫描具备 SSRF 防护、端口限制、DNS 校验与响应体限制；
- 导出 HTML 报告时对页面数据进行转义；
- 浏览器预览不暴露桌面能力；
- 不在源码、日志或 README 中保存真实密钥。

## 常见问题

### 浏览器打开后为什么不能登录或扫描？

浏览器预览没有 Electron 主进程与 Preload API。请安装或运行 JunYue SEO 桌面版。

### 登录失败或提示无法连接 CMS？

检查：

1. 电脑是否可以访问 `https://www.junyuehub.com`；
2. CMS 服务是否正常；
3. 本地开发环境是否设置了正确的 `JUNYUE_CMS_API_URL`；
4. 账号密码是否与 CMS 后台一致。

### 为什么扫描不了 localhost 或公司内网？

工具默认只扫描公网地址，防止被用于访问本机、内网、云元数据等敏感服务。请先将网站发布到公网，再使用正式域名扫描。

### Google Trends 提示缺少密钥？

在“数据源设置”中填写 SerpApi 密钥并保存。未配置密钥时不会发起趋势请求。

### 百度指数为什么没有走势曲线？

当前数据源只提供近 30 天摘要，不提供时间序列。工具不会用模拟数据补齐曲线。

### 报告会上传到服务器吗？

不会。历史报告保存在本机 `localStorage`，最多保留最近 20 份。只有主动访问的目标网站、CMS 和已配置的第三方趋势数据源会收到相应请求。

### Windows 提示未知发布者？

当前安装包未配置代码签名证书。请仅运行来源可信的安装包，正式发布时建议配置签名证书。

## 服务与咨询

“建站优化”页面提供君越官网咨询入口，用于将诊断结果转化为后续改站、内容与 SEO 服务需求。

- 官网：<https://www.junyuehub.com>
- 咨询入口：<https://junyuehub.com/site/contact>

工具内不预设价格、交期或保证性排名承诺，具体方案由人工评估后确认。

## 文档截图说明

README 中的界面截图来自项目真实页面，使用演示数据展示功能布局：

- `docs/images/dashboard.png`：页面诊断工作空间；
- `docs/images/keyword-trends.png`：关键词趋势与数据源设置入口；
- `docs/images/architecture.svg`：桌面端架构与数据流。

截图仅用于说明产品界面，不代表真实客户的扫描结果或第三方数据。
