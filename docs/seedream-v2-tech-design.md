# 千图万词王 · Seedream 5.0 基准画风图鉴与编译器技术方案（v2）

> **状态：** 待评审确认（确认后按本文档第八章里程碑实施）  
> **默认运行基准：** TRAE 内置默认 **Seedream 5.0**（显式标注 **Seedream 5.5** 专属增强能力与边界）  
> **参考依据：** [docs/seedream.md](./seedream.md) · [docs/prd.md](./prd.md) · `animestylelab`（6 维拆解与风格 DNA 结构参考）

---

## 一、改造目标与第一性原理设计原则

当前版本保留了多模型对比（GPT Image 2.6 / Nano Banana 2.1 / Seedream 5.5）的原型壳子，首页卡片主体不统一（混入了人像与纯场景图），画风分类也把「输出形态（贴纸与商业落地）」与「视觉媒介」混在同一层级。

本次改造的目标是将「千图万词王」重塑为 **面向 TRAE 默认 Seedream 5.0 引擎、控制变量同主体对比、符合第一性原理的画风图鉴与结构化提示词编译器**。

### 四条第一性原理铁律

1. **同主体控制变量（Control Subject）**
   - 用户进入首页的核心诉求是“在不知道选什么风格时，能 3 秒横向对比出不同画风的质感、线条与情绪差异”。
   - 因此，首页默认视角（基准 IP 对照）下**全站必须锚定同一高辨识度基准主体**（当前为「戴着超大飞行员护目镜的圆耳蜜蜂猫吉祥物」），彻底剥离主体差异带来的干扰。
   - 按**方案 A** 实施：移除与基准主体不一致的 `cyber_mecha_neko.webp`、`cyber_fantasy_shrine.webp`；现有 7 张同主体蜜蜂猫图先按品类归位作为临时占位，后续统一替换为真实 Seedream 5.0 出图。

2. **审美内核内聚，不盲目套用 6 维平权下拉表单**
   - 借鉴 `animestylelab` 的「风格 DNA 拆解」思路，但不照搬其 6 个平铺下拉框（主题/风格/光线/色彩/构图/用途）。
   - **第一性原理依据**：画风、材质、光线、配色在审美上强耦合（例如 Riso 孔版的灵魂是平光 + 双色叠印 + 棉纸留白；羊毛毡的灵魂是微距侧逆柔光 + 浅景深）。强行拆成 6 个平权必选下拉框，极易让用户配出“Riso + 舞台体积光 + 黑金配色”这类互相打架的提示词。
   - **产品落地方案**：采用**「画风内核默认锁定原味 + 审美 DNA 可视化拆解 + 按需折叠覆写」**的渐进式披露交互——90% 场景开箱即用，10% 进阶微调按需展开。

3. **Seedream 注意力预算（300 字红线）与参数外置**
   - 严格遵循 `docs/seedream.md` 规范：使用完整自然句而非逗号标签堆砌；开头先定图像体裁与版式骨架，句末用简短显式排除句替代 Negative Prompt。
   - **画幅比例、分辨率、透明底参数不写入 Prompt 文本**，改为外置到独立的「Seedream 建议参数面板」，并在输入端静默清洗 `4K`、`8K`、`16:9`、`masterpiece` 等无效词。
   - 全程监控编译结果字数，超过 **300 中文字符** 触发柔和预警，保护 Seedream 注意力不丢失细节。

4. **TRAE 5.0 开箱即用 + 5.5 特性清晰标记**
   - TRAE 环境默认调用 **Seedream 5.0**。因此所有默认编译输出必须保证在 **5.0 上稳定不出假棋盘格、不崩坏密集小字、不出现参考图漂移**。
   - 凡属 **Seedream 5.5 专属/强化** 的能力（原生 RGBA 透明通道、多层复杂小字排版、百轮级像素保持），必须通过显式 `5.5 专属` / `5.5 强化` 徽章与提示语标明，由用户主动切换触发。

---

## 二、Seedream 5.0 基准与 5.5 特性差异标注规范

| 功能模块 / 工程开关 | Seedream 5.0 默认行为（TRAE 开箱即用） | Seedream 5.5 专属 / 强化行为 | 界面标记与防呆提示文案 |
| :--- | :--- | :--- | :--- |
| **全站默认引擎基准** | 全局默认按 `Seedream 5.0` 语法编译 | 支持切换目标版本为 `5.5` 解锁专属特性 | 顶栏 / 编译台标注 `Seedream 5.0 基准` |
| **贴纸 / 抠图素材模式** | 默认输出：**「纯白干净背景，居中留白 10%，干净白色模切贴纸外轮廓，无地面投影、无棋盘格纹理」**（5.0 稳出白底，方便直接抠图） | 开启 `5.5 原生 Alpha` 时输出：**「透明背景 PNG（含 Alpha 通道），四周留白 10%，干净白色模切边缘，无背景、无地面投影、无棋盘格纹理」** | 开关旁标 **`5.0 纯白底`** / **`5.5 原生 Alpha`**；提示：“TRAE 默认 5.0 建议用纯白底防出现灰白棋盘格；切换 5.5 可开启原生透明通道” |
| **精准文案槽位（Typography）** | 推荐**单行简短主标题（≤ 8 汉字或 ≤ 3 英文词）**，自动包裹中文双引号并注入 `画面中只出现以下文字，逐字使用：...` | 支持主标题 + 副标题 / 参数卡等多层级密集小字排版 | 输入超 10 字或含换行时提示：“5.0 建议单行简短标题以防小字崩坏；多层小字建议 5.5 或透明底出图后在 Figma/PS 叠字”；含文案时参数区自动推荐 `2K+` 分辨率 |
| **参考图角色锁定（Keep/Change）** | 前置 `以图1为唯一角色依据`，将「改动项」与「保留项」显式分离，并在保留项中硬编码角色锚点（轮廓、比例、飞行员护目镜） | 多轮连续局部重绘非编辑区像素级保持 | 提示：“5.0 建议单次写清目标画风，连续重绘建议 ≤ 3 轮以防细节衰减（多轮像素级保持为 `5.5 强化`）” |
| **发送到 TRAE（GenerateImage）** | 直接消费 `5.0` 编译产物下发 | 若用户此前在工作台选中了 `5.5 原生 Alpha`，发送至 TRAE 时自动降级编译为 5.0 纯白底安全模板并提示 | 消除原 `web/generation.ts` 中的字符串硬替换 hack，改为结构化重新编译 |

---

## 三、两级画风分类体系与方案 A 素材落位表

### 1. 一级大类重构（5 大正交视觉媒介）

废除原混杂“商业用途”的「贴纸与商业落地」一级分类，将其剥离为右侧轻量交付能力/用途筛选；一级画风严格按视觉语言与媒介拆分为 **5 大类 × 25 个二级主流小类**：

| 序号 | 一级大类 ID | 中文名称 | 品牌色点 | 覆盖的二级主流小类（共 25 项） |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `graphic-print` | 平面与印刷 | 钴蓝 `#2D52EC` | `Riso 孔版叠印` · `瑞士国际网格` · `扁平矢量贴纸` · `孟菲斯波普拼贴` · `新粗野主义` |
| 2 | `illustration-handcraft` | 插画与手绘艺术 | 珊瑚红 `#FF4136` | `现代木刻版画` · `日系复古水彩` · `儿童绘本蜡笔` · `新中式水墨工笔` · `厚涂油画丙烯` |
| 3 | `anime-acg` | 动漫与二次元 | 紫罗兰 `#7C3AED` | `日系赛璐璐动画` · `网点复古漫画` · `游戏立绘视觉小说` · `萌系 Q 版轻 IP` · `国风二次元` |
| 4 | `3d-toy-material` | 3D 潮玩与材质 | 薄荷青 `#00C2B2` | `手作羊毛毡定格` · `软陶粘土微缩` · `磨砂亚克力透明` · `PVC 搪胶盲盒` · `折纸剪纸灯箱` |
| 5 | `photography-realistic` | 摄影与写实光影 | 琥珀黄 `#FF9E00` | `电影胶片摄影` · `微距移轴微缩` · `商业静物棚拍` · `复古拍立得 CCD` · `柔光杂志肖像` |

### 2. 方案 A 素材落位与统一替换规范

> **说明：** 当前仓库中的图片非真实 Seedream 5.0 生成，仅作为阶段性视觉占位；所有非同主体图片（`cyber_mecha_neko.webp`、`cyber_fantasy_shrine.webp`）将从图鉴数据中移除，保持首页 100% 同主体控制变量。

每个画风条目增加 `assetStatus: 'draft' | 'seedream-verified'` 与规范化资源路径 `/assets/images/styles/<styleId>.webp`。首批 25 个二级小类的落位与后续统一替换映射如下：

| styleId | 一级大类 | 二级小类 | 当前临时占位图（方案 A） | 替换目标路径（统一规范） | 初始 `assetStatus` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `riso-overprint` | `graphic-print` | Riso 孔版叠印 | `/assets/images/ip_riso_bee_cat.webp` | `/assets/images/styles/riso-overprint.webp` | `draft` |
| `swiss-grid` | `graphic-print` | 瑞士国际网格 | `/assets/images/ip_swiss_grid_bee_cat.webp` | `/assets/images/styles/swiss-grid.webp` | `draft` |
| `flat-vector-sticker` | `graphic-print` | 扁平矢量贴纸 | `/assets/images/ip_line_sticker_bee_cat.webp` | `/assets/images/styles/flat-vector-sticker.webp` | `draft` |
| `memphis-pop` | `graphic-print` | 孟菲斯波普拼贴 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/memphis-pop.webp` | `draft` |
| `neo-brutalism` | `graphic-print` | 新粗野主义 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/neo-brutalism.webp` | `draft` |
| `modern-woodblock` | `illustration-handcraft` | 现代木刻版画 | `/assets/images/ip_woodblock_bee_cat.webp` | `/assets/images/styles/modern-woodblock.webp` | `draft` |
| `retro-watercolor` | `illustration-handcraft` | 日系复古水彩 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/retro-watercolor.webp` | `draft` |
| `picturebook-crayon` | `illustration-handcraft` | 儿童绘本蜡笔 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/picturebook-crayon.webp` | `draft` |
| `chinese-ink-gongbi` | `illustration-handcraft` | 新中式水墨工笔 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/chinese-ink-gongbi.webp` | `draft` |
| `impasto-oil` | `illustration-handcraft` | 厚涂油画丙烯 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/impasto-oil.webp` | `draft` |
| `cel-shading-anime` | `anime-acg` | 日系赛璐璐动画 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/cel-shading-anime.webp` | `draft` |
| `screentone-manga` | `anime-acg` | 网点复古漫画 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/screentone-manga.webp` | `draft` |
| `game-gacha-vn` | `anime-acg` | 游戏立绘视觉小说 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/game-gacha-vn.webp` | `draft` |
| `chibi-kawaii-ip` | `anime-acg` | 萌系 Q 版轻 IP | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/chibi-kawaii-ip.webp` | `draft` |
| `guochao-anime` | `anime-acg` | 国风二次元 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/guochao-anime.webp` | `draft` |
| `wool-felt-stopmotion` | `3d-toy-material` | 手作羊毛毡定格 | `/assets/images/ip_wool_felt_bee_cat.webp` | `/assets/images/styles/wool-felt-stopmotion.webp` | `draft` |
| `polymer-clay-diorama` | `3d-toy-material` | 软陶粘土微缩 | `/assets/images/ip_clay_diorama_bee_cat.webp` | `/assets/images/styles/polymer-clay-diorama.webp` | `draft` |
| `frosted-acrylic` | `3d-toy-material` | 磨砂亚克力透明 | `/assets/images/ip_frosted_acrylic_bee_cat.webp` | `/assets/images/styles/frosted-acrylic.webp` | `draft` |
| `pvc-vinyl-blindbox` | `3d-toy-material` | PVC 搪胶盲盒 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/pvc-vinyl-blindbox.webp` | `draft` |
| `papercraft-lightbox` | `3d-toy-material` | 折纸剪纸灯箱 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/papercraft-lightbox.webp` | `draft` |
| `cinema-film-kodak` | `photography-realistic` | 电影胶片摄影 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/cinema-film-kodak.webp` | `draft` |
| `tilt-shift-macro` | `photography-realistic` | 微距移轴微缩 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/tilt-shift-macro.webp` | `draft` |
| `studio-product-shot` | `photography-realistic` | 商业静物棚拍 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/studio-product-shot.webp` | `draft` |
| `polaroid-retro-ccd` | `photography-realistic` | 复古拍立得 CCD | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/polaroid-retro-ccd.webp` | `draft` |
| `soft-editorial-portrait` | `photography-realistic` | 柔光杂志肖像 | 无（渲染画风配色纹理占位卡） | `/assets/images/styles/soft-editorial-portrait.webp` | `draft` |

> **占位卡片渲染策略**：当某小类尚未填入真实图像时，卡片视觉区展示以该画风 `colorPalette` 四色条纹、二级小类名称与「待 Seedream 5.0 实测图」角标构成的精细色板样卡，同时保留「编译提示词 / 一键复制」按钮，方便用户直接用网站产出的 Prompt 去生成并回填图像。

---

## 四、核心数据模型升级

涉及文件：[shared/types.ts](../shared/types.ts)、[shared/schema.ts](../shared/schema.ts)、[shared/catalog.ts](../shared/catalog.ts)。

### 1. 类型定义（`shared/types.ts`）

```ts
export type StyleCategoryId =
  | 'graphic-print'
  | 'illustration-handcraft'
  | 'anime-acg'
  | '3d-toy-material'
  | 'photography-realistic';

export type DeliverableMode = 'poster' | 'sticker' | 'reference';

export type SeedreamVersionTarget = '5.0' | '5.5';

export type AssetStatus = 'draft' | 'seedream-verified';

export type AspectRatioOption = '1:1' | '3:4 小红书' | '16:9 封面';

export interface StyleColorPalette {
  name: string;        // 如 "Riso 朱红与钴蓝专色"
  hexes: string[];     // Top 4 主色值，如 ["#FF4136", "#2D52EC", "#FF9E00", "#F7F6F2"]
}

export interface StyleAestheticKernel {
  genre: string;                // 默认体裁骨架，如 "一张竖版商业海报"
  styleAndMaterial: string;     // 核心画风流派与物理材质工艺
  compositionAndMargin: string; // 版式构图与留白约束
  lightingAndCamera: string;    // 具体光源方向 / 胶片型号 / 镜头景别
  colorPalette: StyleColorPalette;
  exclusions: string;           // 句末显式排除句（替代负向词）
  anchorFeatures: string[];     // 必保审美特征（3 项），用于 DNA 展示与参考图保留
  similarStyleIds: string[];    // 同主体相近画风 ID（用于一键对比）
}

export interface StyleItem {
  id: string;
  category: StyleCategoryId;
  subCategory: string;          // 二级小类中文名，如 "Riso 孔版叠印"
  title: string;
  caseTitle: string;
  ipImage: string | null;       // 基准主体图；null 时前端渲染色板占位卡
  caseImage: string | null;     // 商业成品案例图
  assetStatus: AssetStatus;
  tags: string[];               // 检索与特征标签
  supportsSticker: boolean;     // 是否天然适合白边贴纸模切
  supportsTypography: boolean;  // 是否适合带精准文案的海报排版
  defaultSubject: string;
  defaultTypo: string;
  defaultAspectRatio: AspectRatioOption;
  kernel: StyleAestheticKernel;
  seedreamNotes: {
    strength: string;           // 5.0 实测优势描述
    boundaryTip?: string;       // 5.0 边界提醒（如字体/光影注意事项）
  };
}

export interface StyleOverrides {
  lighting?: string;            // undefined 表示锁定画风原味
  colorPalette?: string;
  composition?: string;
}

export interface CompilePromptInput {
  style: StyleItem;
  mode: DeliverableMode;
  seedreamVersion: SeedreamVersionTarget;
  subject: string;
  typography: string;
  aspectRatio: AspectRatioOption;
  dieCutBorder?: boolean;       // sticker 模式下是否加白色模切边
  overrides?: StyleOverrides;
}

export type PromptSegmentKind =
  | 'skeleton'
  | 'style'
  | 'subject'
  | 'typography'
  | 'lighting'
  | 'color'
  | 'composition'
  | 'engineering'
  | 'exclusion';

export interface PromptSegment {
  kind: PromptSegmentKind;
  label: string;
  text: string;
}

export interface CompileWarning {
  code: 'over-300-chars' | 'stripped-invalid-tokens' | 'v50-typo-length' | 'v55-alpha-selected' | 'v50-ref-rounds';
  level: 'info' | 'warn';
  message: string;
}

export interface RecommendedSettings {
  modelVersion: SeedreamVersionTarget;
  aspectRatio: AspectRatioOption;
  resolution: '1K' | '2K' | '4K';
  backgroundMode: 'transparent-png' | 'solid-white' | 'scene';
  referenceImagesTip: string;
}

export interface CompilePromptOutput {
  segments: PromptSegment[];
  full: string;
  subjectText: string;
  typoText: string;
  charCount: number;
  maxRecommendedChars: 300;
  isOverLimit: boolean;
  strippedTokens: string[];
  warnings: CompileWarning[];
  recommendedSettings: RecommendedSettings;
}
```

### 2. 存储 Schema 向后兼容（`shared/schema.ts`）

当前已有用户词库持久化数据使用 `modelKeySchema`、`alphaEnabled`、`characterLocked` 等字段。为避免升级后读取旧存储报错，采取**向后兼容扩展**：
- `deliverableModeSchema = z.enum(['poster', 'sticker', 'reference'])`
- `seedreamVersionSchema = z.enum(['5.0', '5.5'])`
- `recipeInputSchema` 保留既有字段（`model` 设为 `.default('seedream')`、`alphaEnabled` / `characterLocked` 保留兼容），同时新增可选字段：
  - `mode: deliverableModeSchema.optional()`
  - `seedreamVersion: seedreamVersionSchema.optional()`
  - `overrides: z.object({ lighting: z.string().optional(), colorPalette: z.string().optional(), composition: z.string().optional() }).optional()`
- `SavedPromptRecipe` / `AppState` 读取旧记录时，若缺少 `mode`，自动按 `alphaEnabled ? 'sticker' : characterLocked ? 'reference' : 'poster'` 回退推断。

---

## 五、Seedream 5.0 提示词编译引擎与 TRAE 桥接改造

涉及文件：[shared/catalog.ts](../shared/catalog.ts)、[web/generation.ts](../web/generation.ts)。

### 1. 无效词清洗与字数计算

在 `compilePrompt()` 入口先对用户输入的 `subject` 与 `typography` 执行清洗：
- **无效参数词正则表**：匹配并移除独立的 `4K`、`8K`、`2K`、`UHD`、`HD`、`16:9`、`9:16`、`3:4`、`4:3`、`1:1`、`masterpiece`、`best quality`、`ultra detailed`、`extremely detailed`、`high quality`、`超高清`、`大师杰作`（大小写不敏感，清理多余逗号与空格）。
- 若 `strippedTokens.length > 0`，向 `warnings` 写入 `stripped-invalid-tokens` 提示：“已自动过滤无效画幅/质量词（${tokens}），请直接在右侧建议参数区选择”。
- `charCount` 统计 `full.length`；当 `charCount > 300` 时，`isOverLimit = true` 并写入 `over-300-chars` 警告：“当前已达 ${charCount} 字（超过 Seedream 300 字建议红线），细节可能被忽略，建议精简主体或关闭非必要覆写”。

### 2. 三套编译模式模板

编译器根据 `mode` 与 `seedreamVersion` 动态组装自然语言整句（**严禁输出英文标签串、严禁将画幅与分辨率写入文本**）：

1. **模式一：`poster`（商业海报 / 视觉主图 · 五段式骨架）**
   - `skeleton`: `${kernel.genre}，`
   - `style`: `${kernel.styleAndMaterial}。`
   - `subject`: `主体为${cleanSubject}，`
   - `composition` & `lighting` & `color`: `${activeComposition}，采用${activeLighting}与${activeColorPalette}。`
   - `typography`（文案非空时）: `画面中只出现以下文字，逐字使用：居中醒目排版的“${cleanTypo}”。`
     - 若文案为空：`画面中不出现任何文字、水印或徽章。`
     - 若 `seedreamVersion === '5.0'` 且（`cleanTypo.length > 10` 或包含换行）：追加 `v50-typo-length` 提醒。
   - `exclusion`: `${kernel.exclusions}。`

2. **模式二：`sticker`（贴纸 / 视觉资产 · 5.0 纯白底默认 vs 5.5 原生 Alpha）**
   - `style`: `${kernel.styleAndMaterial}，`
   - `subject`: `主体为${cleanSubject}，`
   - `composition` & `lighting` & `color`: `居中构图，四周保留约 10% 边距${dieCutBorder ? '，带有干净的白色模切贴纸外轮廓' : ''}，采用${activeLighting}与${activeColorPalette}。`
   - `engineering` & `exclusion`：
     - **当 `seedreamVersion === '5.0'`（默认）**：`置于纯净纯白背景之上。无地面投影、无棋盘格纹理、无多余文字或杂物。`（`recommendedSettings.backgroundMode = 'solid-white'`）
     - **当 `seedreamVersion === '5.5'`**：`透明背景 PNG（含 Alpha 通道）。无任何背景、无地面投影、无棋盘格纹理、无多余文字。`（`recommendedSettings.backgroundMode = 'transparent-png'`，并附 `v55-alpha-selected` 提示）

3. **模式三：`reference`（参考图角色锁定转绘 · Keep / Change 分离）**
   - `engineering`（头部）: `以图1为唯一角色依据。`
   - `style` + `subject`: `只做以下修改：1. 将图1中的角色转换为${kernel.styleAndMaterial}；2. 主体呈现${cleanSubject}，采用${activeComposition}、${activeLighting}与${activeColorPalette}${cleanTypo ? `，画面中只出现以下文字，逐字使用：“${cleanTypo}”` : ''}。`
   - `engineering`（尾部 Keep 硬锚点）: `严格保留图1中角色的${kernel.anchorFeatures.join('、')}与头部比例特征不变，保持光线与画面自然融合。`
   - `exclusion`: `${kernel.exclusions}，不要增加无关道具或多余文字。`
   - 同时附加 `v50-ref-rounds` 提示（仅在 `5.0` 下显示）。

### 3. `web/generation.ts` 桥接改造

- 移除原先 `adaptPromptForGenerateImage()` 对字符串 `'原生透明背景与干净白色模切贴纸边缘'` 的硬编码 `.replace()`。
- 当用户在 TRAE 宿主内点击「发送到 TRAE 生图」时，调用 `compilePrompt({ ...currentInput, seedreamVersion: '5.0' })` 获取 TRAE 原生适配的 5.0 提示词（若原在界面选择了 `5.5 原生 Alpha`，按钮文案/提示明确告知“已自动转为 TRAE 5.0 纯白底安全指令”），并附带 `recommendedSettings.aspectRatio` 与基准主体参考图提示。

---

## 六、前端页面与交互设计（`web/`）

### 1. 首页：`web/pages/StyleGalleryPage.tsx`

- **Hero 区**：
  - 副标签校准为 `SEEDREAM 5.0 BENCHMARK · 同主体控制变量画风与提示词库`。
  - 标题与说明明确「以 Seedream 5.0 为默认编译基准，控制同一主体对照 25 种主流画风」。
  - 保留「基准 IP 对照 / 商业成品案例」Segmented Control。
- **基准主体锚点说明条**：
  - 紧接 Hero 区下方展示一条轻巧的基准锚点信息栏：说明当前全站锚定「戴飞行员护目镜的圆耳蜜蜂猫吉祥物」控制变量，并标明当前处于方案 A 占位阶段（带“已收录 X / 25 个主流小类画风配方”统计）。
- **两行联动两级筛选栏**（解决原下拉箭头误导与折行问题）：
  - **第一行（一级大类 + 能力捷径）**：
    - `全部画风 (25)` + 5 大一级类胶囊（带品牌色点 + 该类画风数，如 `平面与印刷 5`、`插画与手绘艺术 5` 等，去掉 `expand_more` 箭头）。
    - 右侧放置轻量交付过滤开关：`仅看已配图`、`适合贴纸`、`适合带文案海报`。
  - **第二行（二级小类条，按需平滑展开）**：
    - 当选中任意一级大类时，在第一行下方平滑展示该大类对应的全部二级小类胶囊（含 `全部 [该大类]`），点击即可精准过滤，不遮挡下方卡片网格。
- **卡片网格与「同主体双画风对比」**：
  - 卡片左上角展示二级小类胶囊 + `assetStatus` 状态徽章（`Seedream 5.0 实测` 或 `占位预览`）。
  - 卡片操作支持：**「编译提示词」**、**「一键复制 5.0 Prompt」**、**「+ 加入对比」**。
  - 当用户勾选任意 2 个画风时，底部出现浮动对比条，点击「并排 / 滑动对比」打开 **同主体双画风对比 Modal / Drawer**：
    - 支持**并排对比**与**左右滑动对比**两个画风下的同主体视觉图；
    - 下方并排对比两者的**审美 DNA**（材质工艺、默认光影、默认色板 4 色块、构图留白、5.0 适用边界）。

### 2. 编译工作台：`web/pages/PromptWorkbenchPage.tsx`

- **左栏（55% 视觉预览与审美 DNA 拆解区）**：
  - 顶部栏支持切换：`单图预览` / `与相近画风对比`（从 `kernel.similarStyleIds` 一键拉取最接近的画风做滑块或并排对比，解决选型犹豫）。
  - 预览图下方新增 **「画风审美 DNA 卡片」**：以 4 个紧凑模块直观呈现该画风的默认组成——`默认体裁与材质`、`原生光源`、`默认色板（含 Hex 色块）`、`必保锚点特征`，以及 `Seedream 5.0 实测点评与边界提醒`。
- **右栏（45% Seedream 三层渐进式编译器）**：
  1. **第一层：交付模式与引擎版本**
     - 交付模式分段按钮：`商业海报` / `贴纸素材` / `参考图转绘`；
     - 引擎版本切换：`Seedream 5.0（TRAE 默认）` / `Seedream 5.5（增强）`，切换时在对应开关旁高亮 `5.5 专属` 特性差异。
  2. **第二层：核心创意输入**
     - **画面主体（Subject）**：自由输入，输入无效词时下方即时显示轻提示“已自动过滤 `4K, 16:9` 等无效词”。
     - **精准文案槽位（Typography）**：poster / reference 模式下可用（可留空表示无文字），附「5.0 建议 ≤ 8 字」与「严格品牌字体建议后期叠字」轻提示；sticker 模式下切换为「白色模切描边」开关。
  3. **第三层：审美 DNA 覆写微调（默认折叠，锁定画风原味）**
     - 默认显示“已锁定画风原味光影与配色（推荐）”；点击展开后，可独立选择覆写 `光线`、`色彩`、`构图`（或一键“恢复画风原味”）。
  4. **输出层：实时高亮编译输出 + 300 字红线 + 建议参数区**
     - 编译框按语义段（骨架 / 画风材质 / 主体 / 文案 / 工程开关 / 排除项）柔和染色高亮，便于看清结构，点击复制时输出干净整句；
     - 输出框右下角显示 **`${charCount} / 300 字`** 实时计数器（超 300 字变琥珀色警示）；
     - 下方展示紧凑的 **「Seedream 建议参数面板」**（`画幅比例选择器` + `建议分辨率` + `背景模式` + `参考图建议`）；
     - 底部操作栏：`一键复制 5.0 Prompt`、`发送至 TRAE 生图`（宿主模式）、`复制 JSON 配方`、`收藏至我的词库`。

### 3. 其他页面与导航校准

- [web/components/Header.tsx](../web/components/Header.tsx)：全局搜索支持按一级大类、二级小类、画风标题与标签检索；右侧保留「我的词库」计数与 Pro 弹窗校准。
- [web/pages/WorkflowChainsPage.tsx](../web/pages/WorkflowChainsPage.tsx)：工作流步骤校准为 `Seedream 5.0` 默认规范（例如贴纸流默认走 5.0 纯白底模切，标明 5.5 可升级原生 Alpha）。
- [web/pages/MoodboardPage.tsx](../web/pages/MoodboardPage.tsx)：展示已收藏配方对应的交付模式与 Seedream 版本徽章，兼容旧格式收藏条目。

---

## 七、服务端 MCP Tools、Skill 与文档同步

1. **`server/main.ts`**
   - `list_styles`：支持 `category`（5 大一级类 ID）、`subCategory`（二级小类）、`supportsSticker`、`keyword` 参数，返回两级分类目录与摘要列表。
   - `get_style`：返回完整 `StyleItem`（含 `kernel`、`seedreamNotes`、`assetStatus`）及推荐对比的相近画风摘要。
   - `compile_prompt`：入参扩展 `mode`（默认 `'poster'`）、`seedreamVersion`（默认 `'5.0'`）、`dieCutBorder`、`overrides`；出参返回 `prompt`、`segments`、`charCount`、`isOverLimit`、`strippedTokens`、`warnings`、`recommendedSettings`。
   - `save_recipe` / `list_recipes`：兼容新扩展字段的 Zod 校验与存储读写。
2. **`skills/qiantu-wanciwang/SKILL.md`**
   - 更新工具调用指引：明确 TRAE 默认按 `seedreamVersion: '5.0'` 编译，遇原生 Alpha 或密集小字需求时说明 `5.5` 差异。
3. **`docs/seedream.md`**
   - 补充「5.0 默认基线 vs 5.5 专属增强」对照章节，使文档与实际编译器行为 100% 一致。

---

## 八、实施里程碑与验收清单

### 实施顺序

| 阶段 | 涉及范围 | 核心产出 |
| :--- | :--- | :--- |
| **Step 1** | `shared/types.ts`、`shared/schema.ts`、`shared/catalog.ts` | 5 大类 × 25 小类画风内核数据（方案 A 落位）、向后兼容 Schema、Seedream 5.0/5.5 三模式编译引擎 |
| **Step 2** | `server/main.ts`、`web/generation.ts` | 更新 MCP 工具入出参 Schema 与运行逻辑；消除 `generation.ts` 字符串替换 hack |
| **Step 3** | `web/pages/StyleGalleryPage.tsx`（及对比抽屉组件） | 同主体控制变量首页、两行联动两级筛选栏、占位色板卡、同主体双画风并排/滑动对比 |
| **Step 4** | `web/pages/PromptWorkbenchPage.tsx`、`Header.tsx`、`WorkflowChainsPage.tsx`、`MoodboardPage.tsx` | Seedream 三层渐进式编译器、5.0/5.5 特性标记、300 字红线、独立参数面板、相近画风对比 |
| **Step 5** | `docs/seedream.md`、`skills/qiantu-wanciwang/SKILL.md`、`README.md` | 文档与技能说明同步 |
| **Step 6** | 清理与构建校验 | 清理未引用的非同主体图片（`cyber_mecha_neko.webp`、`cyber_fantasy_shrine.webp`），运行 `npm run check` 与 `npm run build` |

### 验收清单

- [ ] 首页默认不出现跨主体干扰图，两级分类（5 大类 × 二级小类）切换流畅且无折行错位。
- [ ] 工作台默认输出完全符合 **Seedream 5.0** 规范（完整自然句、不写画幅进文本、贴纸默认纯白底防棋盘格、超过 300 字警示、无效词自动清洗）。
- [ ] 所有 **Seedream 5.5** 专属能力（原生 Alpha、多层密集小字、多轮像素级保持）均有清晰标记提示。
- [ ] `npm run lint`、`npm run typecheck`、`npm run check`、`npm run build` 全部通过零警告零报错。

### 后续统一替换图片操作指南

后续你用真实 Seedream 5.0 生成 25 张同主体画风样图后，只需：
1. 将 `.webp` 图片按第三章表格中的 `替换目标路径` 放入 `web/assets/images/styles/<styleId>.webp`；
2. 在 `shared/catalog.ts` 中将对应条目的 `ipImage` 指向该路径，并将 `assetStatus` 改为 `'seedream-verified'`，全站图鉴、对比器与工作台即刻自动切换为真实实测图。
