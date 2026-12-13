# 千图万词王 · Seedream 5.0 基准画风图鉴与编译器

> **面向同一基准 IP 的控制变量视觉图鉴 + Seedream 5.0/5.5 结构化提示词编译器 + 商用交付工作台。**

**千图万词王**（`qiantu-wanciwang`）将温暖的美术馆纸感画布（`#F7F6F2`）与高饱和度科技品牌色结合，默认以「SEED娘（科技偶像少女）」为主体并支持切换「TRAE宝（方块机器人）」，帮助设计师在 5 大视觉媒介、50 个主流小类之间直观比较画风、材质、光影与情绪差异。

---

## 核心特性

### 1. 控制变量画风图鉴（`StyleGalleryPage`）

- **双模式对照**：支持在 **「基准 IP 对照」**（全站锚定同一高辨识度 IP 形象，剥离主体干扰，纯粹对比画风、材质与构图贡献）与 **「商业成品案例」** 之间一键切换。
- **两级交叉筛选**：5 大正交视觉媒介（平面与印刷、插画与手绘艺术、动漫与二次元、3D 潮玩与材质、摄影与写实光影）与 50 个二级小类联动过滤，另提供已配图、贴纸、文案海报能力捷径。
- **同主体双画风对比**：任选两个画风，并排或滑动比较视觉样本与审美 DNA（材质、光影、色板、构图、5.0 边界）。
- **方案 A 占位机制**：未提供真实样本的小类展示四色精细色板卡，并明确标注「待 Seedream 5.0 实测图」。
- **全局检索与快捷复制**：支持 `⌘K` 搜索分类、画风、标题与标签，一键复制 5.0 参考图锁定 Prompt 或直达编译台。

### 2. 三层渐进式 Seedream 编译台（`PromptWorkbenchPage`）

- **交付与版本**：商业海报 / 贴纸素材 / 参考图转绘，默认 Seedream 5.0，可主动切换 5.5 增强能力。
- **审美 DNA 可视化**：展示默认体裁材质、原生光源、四色色板、必保锚点与 Seedream 5.0 实测边界，并可一键拉取相近画风对比。
- **核心输入与原味锁定**：编辑主体、精准文案；画风光影、配色、构图默认锁定，按需折叠覆写或恢复原味。
- **安全编译输出**：语义段柔和染色，实时统计 300 字红线，自动清洗 `4K`、`16:9`、`masterpiece` 等无效词；画幅、分辨率与背景模式独立展示。
- **TRAE 安全桥接**：选择 5.5 Alpha 后发送时，结构化重编为 5.0 纯白底指令，不再使用字符串替换。支持复制 Prompt、JSON 配方与收藏。

### 3. 商业工作流与我的词库（`WorkflowChainsPage` & `MoodboardPage`）

- **商业工作流**：沉淀经过真实项目验证的端到端生图链路（如 IP 模切贴纸流水线、Riso 快闪主视觉、潮玩材质打样等），一键载入编译台。
- **我的词库**：持久化保存定制配方、交付模式、Seedream 版本与工程参数，兼容旧版 `alphaEnabled` / `characterLocked` 记录，随时回溯、二次编译或清理。

---

## 品牌视觉与设计系统

| 视觉维度             | 规范定义                                                                                                     |
| :------------------- | :----------------------------------------------------------------------------------------------------------- |
| **背景与纸感画布**   | 暖纸白 `#F7F6F2`（Surface）、纯白卡片 `#FFFFFF`（Container Lowest）、暖灰边框 `#E6E4DD`                      |
| **品牌主色与辅助色** | 钴蓝 `#2D52EC`（Primary）、炭黑 `#14161C`（Ink Black）、珊瑚红 `#FF4136`、薄荷青 `#00C2B2`、琥珀黄 `#FF9E00` |
| **字体栈**           | `Noto Sans SC`（中文标题与正文）+ `Inter`（英文技术标签）+ `JetBrains Mono`（`{ >_* }` 编译块与参数）        |
| **布局与圆角**       | 1440px Swiss-Grid 最大宽度、24px 页边距、`6px–16px` 建筑感圆角与 `9999px` 筛选胶囊                           |

---

## Seedream 编译规范

- **自然句而非标签串**：先定体裁骨架，再描述画风材质、主体、构图光影与排除项。
- **参数外置**：画幅、分辨率、透明底通过 `recommendedSettings` 返回，不写入 Prompt。
- **版本边界**：5.0 默认纯白底贴纸、简短单行标题、≤ 3 轮参考重绘；5.5 专属 Alpha、密集小字与多轮像素级保持均有显式标记。
- **长度与清洗**：无效参数词自动过滤，完整结果超过 300 中文字符触发柔和预警。
- **向后兼容**：旧词库记录自动推断交付模式并补齐 Seedream 5.0 版本字段。

详细模板见 [docs/seedream.md](docs/seedream.md)，GPT Image 适配见 [docs/gpt-image-adaptation.md](docs/gpt-image-adaptation.md)，Nano Banana 3 最新规范见 [docs/nano-banana-3.md](docs/nano-banana-3.md)，完整产品与技术方案见 [docs/seedream-v2-tech-design.md](docs/seedream-v2-tech-design.md)。

---

## 技术栈与目录结构

本项目基于 **React 18 + TypeScript + Tailwind CSS + Zod** 构建，并作为标准 **Trae App / MCP App** 运行于 `@byted-trae/trae-app-kit` 与 `@modelcontextprotocol/ext-apps` 之上：

```text
.
├── prd.md                    # 产品与技术方案文档（PRD）
├── package.json              # 依赖与构建脚本
├── tailwind.config.js        # 品牌设计 Token 配置
├── trae-app.json             # Trae App 应用元信息
├── web/                      # 前端视图层（React + React Router）
│   ├── app.tsx               # 应用主入口与路由配置
│   ├── components/           # 公共组件（Header 等）
│   ├── pages/                # 四大核心页面（灵感库、编译台、工作流、我的词库）
│   └── assets/               # 本地化画风样本与品牌图标资源
├── server/                   # 服务端与 MCP 工具层
│   └── main.ts               # defineApp 服务逻辑、状态持久化与 Schema 校验
├── shared/                   # 前后端共享层
│   ├── catalog.ts            # 画风图鉴数据、工作流链路与 Prompt 编译引擎
│   ├── schema.ts             # Zod 状态与入参校验模型
│   └── types.ts              # TypeScript 类型定义
├── styles/                   # Tailwind 样式源文件
├── scripts/                  # 构建与 CSS 内联辅助脚本
├── skills/                   # Agent Skill 定义（qiantu-wanciwang）
└── package/                  # 插件与 MCP 能力清单
```

---

## 快速开始

### 环境要求

- **Node.js** `>= 20`

### 安装依赖

```bash
npm install
```

### 常用开发与构建命令

```bash
# 编译 Tailwind CSS 并内联样式
npm run styles

# 代码规范检查（ESLint，零警告要求）
npm run lint

# TypeScript 类型检查
npm run typecheck

# 完整检查（Lint + Typecheck + trae-app check）
npm run check

# 生产构建（Lint + Typecheck + trae-app build）
npm run build

# 启动生产服务
npm start
```

---

## 协议

本项目遵循 [Apache-2.0](file:///Users/liquanfeng/Desktop/prompt10000/package.json) 开源协议。

---

_Last reviewed: 2026-12-12_
