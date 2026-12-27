# 千图万词王 · AI 画风图鉴与多模型提示词编译器

> **66 种画风 · 5 大视觉媒介 · SEED娘、TRAE宝与其他主体 · Seedream / GPT Image / Nano Banana 多模型编译**

**千图万词王**（`qiantu-wanciwang`）面向 AI 生图创作者，把「看图选风格」和「写提示词」合并成一件事：先浏览样图并比较画风，再把主体、动作、场景、文案与光影编译成目标模型可直接使用的提示词，并收藏为可复用配方。

---

## 核心能力

### 1. 风格库（首页 `/`）

- **66 种画风**：平面与印刷、插画与手绘艺术、动漫与二次元、3D 潮玩与材质、摄影与写实光影 5 大媒介。
- **主体筛选**　默认「全部」，可以单独选择 SEED娘或 TRAE宝。GPT Image 2.6 Flare 还可以筛选「其他」主体。
- **多模型切换**：Seedream 5.0 / 5.5、GPT Image 2.6 Flare / Sunburst、Nano Banana 3，模型按钮带厂商标识；是否可点击由后台是否已上传对应模型样图动态决定。
- **分类与排序**：一级分类 Tab + 二级小类联动筛选，支持「按时间」与「按收藏」两种排序；标题栏展示全站收藏数。
- **双画风对比**　选两个画风并排或滑动查看样图和材质、光影、配色、构图。两张样图采用相同的 SEED娘或 TRAE宝时会标明「同主体画风对比」。
- **卡片快捷操作**：一键复制当前模型提示词、收藏配方或进入创作台；缺图时显示「暂无样图」，请求失败时可以重试。
- **全局检索**：`⌘K` 搜索分类、画风、标题与标签。

### 2. 创作台（`/studio`、`/studio/:styleId`）

- **交付模式**：商业海报、贴纸素材、参考图转绘。
- **模型适配**：按 Seedream 5.0/5.5、GPT Image 2.6 或 Nano Banana 3 输出不同结构的提示词，并给出各自的画幅、尺寸、背景等建议参数。
- **审美 DNA 可视化**：展示默认体裁材质、光源、四色色板、必保锚点与版本边界。
- **原味锁定与覆写**：画风光影、配色、构图默认锁定，可按需展开覆写或恢复原味。
- **安全编译**：语义分段染色，实时 300 字预警，自动清洗 `4K`、`16:9`、`masterpiece` 等无效词。
- **输出与收藏**：可复制适配当前模型的提示词或收藏配方。从灵感库或风格库进入时，返回按钮会回到对应来源。

### 3. 灵感库（`/inspiration`）

- 固定列分配的瀑布流布局，卡片宽高比与原图一致。
- 基于后端 `offset + limit` 分页接口无限加载，总数读取接口 `total` 字段，无更多数据时显示「已经到底了」。
- 预生成图片尺寸清单用于比例占位，配合骨架屏与淡入过渡，避免加载闪动。
- 滚动到页面下方时显示「回到顶部」快捷按钮。

### 4. 说明书（`/manual`）

内置 8 个章节：本站介绍、第一次出图、TRAE Skill 调用、模型怎么选、Seedream、GPT Image、Nano Banana 3、海报贴纸转绘案例与常见问题。

### 5. 我的收藏（`/moodboard`）

持久化保存画风、模型版本、交付模式、主体与编译后的提示词，可继续编译或移除。

### 6. 商业工作流（`/workflows`）

沉淀 3 条经过真实项目验证的链路：IP 模切贴纸流水线、Riso 快闪主视觉、潮玩材质打样；每条链路可一键在创作台打开对应画风。

### 7. 管理后台（`/admin`，仅管理员）

- 数据统计：访问、搜索、模型/主体切换、复制、收藏等事件看板。
- 画风与提示词：新增、编辑、删除画风，维护分类、标签、审美 DNA 与默认文案。
- 模型管理：按 `模型 × 主体` 上传样图；图片存入数据库，前台按可用性自动放开模型切换。
- 图片上传采用「一次性上传地址 + 原始字节直传」，避免 Base64 经 MCP JSON 传输触发 413。

### 8. Agent Skill 与 MCP 工具

在 TRAE 对话中可直接调用 `list_styles`、`get_style`、`compile_prompt`、`list_subjects`、`list_workflows`、`list_recipes`、`save_recipe`、`remove_recipe` 等工具完成检索、编译与收藏；管理员还可读写站点内容、模型配置、样图与统计数据。

---

## 画风与主体

| 一级分类 | 画风数 | 示例二级小类 |
| :--- | ---: | :--- |
| 平面与印刷 | 10 | 瑞士网格、Riso 孔版、构成主义海报、新粗野主义 |
| 插画与手绘艺术 | 10 | 复古水彩、厚涂油画、彩色铅笔、铜版雕刻 |
| 动漫与二次元 | 10 | 赛璐璐动画、90 年代 OVA、国潮动漫、Y2K 动漫 |
| 3D 潮玩与材质 | 10 | 软陶微缩、羊毛毡定格、磨砂亚克力、PVC 盲盒 |
| 摄影与写实光影 | 10 | 胶片摄影、鱼眼 Lomo、热成像、棚拍产品图 |

**主体预设**：`seed`（默认，官方）与 `trae`（可切换）对外开放；`kitty`、`hajimi` 的预设数据保留，但不在界面中开放选择。

---

## 提示词编译规范

- **自然句而非标签串**：先定体裁骨架，再描述画风材质、主体、动作场景、构图光影与排除项。
- **参数外置**：画幅、分辨率、透明底与背景模式通过 `recommendedSettings` 返回，不写入 Prompt。
- **版本边界**：Seedream 5.0 默认纯白底贴纸、简短单行标题、≤ 3 轮参考重绘；5.5 专属 Alpha、密集小字与多轮像素级保持均有显式标记。
- **长度与清洗**：无效参数词自动过滤，完整结果超过 300 中文字符触发柔和预警。
- **向后兼容**：旧词库记录自动推断交付模式并补齐模型版本字段。

各模型细则见 [Seedream 规范](docs/seedream.md)、[GPT Image 适配](docs/gpt-image-adaptation.md)、[Nano Banana 3 规范](docs/nano-banana-3.md)，完整产品方案见 [PRD](docs/prd.md) 与 [技术设计](docs/seedream-v2-tech-design.md)。

---

## 技术架构

前端为 **React 18 + TypeScript + Tailwind CSS + React Router（HashRouter）**，校验层使用 **Zod**；应用基于 `@byted-trae/trae-app-kit` 与 `@modelcontextprotocol/ext-apps` 同时运行在 Web 与 TRAE App / MCP App 环境。站点内容、样图与统计事件存放在托管数据库（PostgreSQL，经 REST 访问），图片通过公开路由 `/images/:styleId/:kind` 输出。

```text
.
├── docs/                    # PRD、Seedream / GPT Image / Nano Banana 规范
├── package/                 # 插件与 MCP 能力清单、Skill 定义
├── plugin/                  # 本地打包产物（构建生成，已忽略）
├── scripts/                 # CSS 内联、图片比例清单等构建辅助
├── server/                  # 服务端与 MCP 工具层
│   ├── main.ts              # defineApp、工具、路由与内容读写
│   ├── content.ts           # 站点内容存取
│   ├── database.ts          # 托管数据库 REST 客户端
│   ├── analytics.ts         # 埋点与统计看板
│   └── origin.ts            # 请求来源推导
├── shared/                  # 前后端共享
│   ├── catalog.ts           # 画风数据、主体预设、工作流与 Seedream 编译
│   ├── gpt-image.ts         # GPT Image 编译
│   ├── nano-banana.ts       # Nano Banana 编译
│   ├── image-models.ts      # 模型家族、版本与可用性
│   ├── image-ratios.ts      # 灵感库图片尺寸清单
│   ├── inspiration.ts       # 灵感库分页
│   ├── analytics.ts         # 统计事件与看板类型
│   ├── schema.ts            # Zod 状态与入参校验
│   └── types.ts             # TypeScript 类型
├── styles/                  # Tailwind 源样式
├── tests/                   # Vitest 测试
├── web/                     # 前端
│   ├── app.tsx              # 路由、全局状态与按路由 SEO 标题
│   ├── main.ts              # 挂载、数据读写与端内桥接
│   ├── pages/               # 风格库、灵感库、创作台、说明书、收藏、后台
│   ├── components/          # Header、模型切换、对比弹窗、预览等
│   ├── manual/              # 说明书章节与案例
│   └── assets/              # 画风图片、字体与 favicon / 分享图
├── skills/                  # Agent Skill 源文件
├── trae-app.json            # 本地应用元信息
├── trae-app.release.json    # 发布资料
└── trae-app.structure.json  # 工程结构与构建入口声明
```

---

## 本地开发

环境要求：**Node.js >= 20**。

```bash
npm install

# 编译 Tailwind CSS 并内联样式
npm run styles

# 代码规范检查
npm run lint

# TypeScript 类型检查
npm run typecheck

# 单元测试（Vitest）
npm test

# 完整检查（Lint + Typecheck + Test + trae-app check）
npm run check

# 生产构建（Lint + Typecheck + Test + trae-app build）
npm run build

# 启动生产服务
npm start
```

---

## SEO / GEO 与分享信息

- **静态 head**：`web/index.html` 提供标题、描述、关键词、canonical、Open Graph、Twitter Card、`theme-color`、manifest 与 JSON-LD（WebSite、SoftwareApplication、FAQPage）。
- **按路由标题**：`web/app.tsx` 的 `RouteMeta` 会在风格库、灵感库、创作台、说明书、收藏、工作流与后台之间同步更新 `document.title`、描述与 OG 标题。
- **站点图标**：`web/assets/icons/` 下包含 `favicon.ico`、32px PNG、`apple-touch-icon.png` 与 1200×630 分享图 `og-cover.jpg`。
- **爬虫入口**：服务端提供 `/robots.txt`、`/sitemap.xml` 与面向 AI 助手的 `/llms.txt`，均按请求域名动态生成绝对地址。
- **域名变更**：canonical、OG 与 JSON-LD 中的 `https://wanciwang.traesite.cn` 需与部署域名保持一致。

---

## 协议

本项目遵循 [Apache-2.0](package.json) 协议。

---

_Last reviewed: 2026-12-13_
