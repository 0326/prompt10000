# 跨模型平面 / 插画 / IP 视觉提示词展示与编译平台（产品与技术方案）

> **核心定位：** 解决 AI 时代“生成效率高但审美稀缺、跨模型提示词表现不一致”的问题，打造面向**平面设计、插画创作与 IP 视觉延展**的“控制变量视觉图鉴 + 多模型提示词编译器 + 工程交付工作台”。

---

## 1. 产品愿景与核心差异化

传统提示词站点多为“单图瀑布流 + 文本复制框”，存在三大痛点：
1. **视觉对比失真：** 同一风格配不同主体，或不同风格配不同主体，用户无法判断“到底是风格词起了作用，还是主体本身好看”。
2. **缺乏模型适配：** 同一套描述词直接丢给 **GPT Image**、**Nano Banana** 与 **Seedream**，因语言结构、空间/排版能力及负向词机制不同，出图稳定性差异很大。
3. **缺少商用工程属性：** 平面与 IP 视觉落地常需要透明底/贴纸模切、精确文字排版占位、角色参考图锁定以及色彩搭配筛选。

**本方案的核心差异化：**
* **控制变量对照（基准 IP 锚定）：** 全站默认使用同一套高辨识度基准 IP 形象渲染基础卡片，突出**画风、材质、构图**三者的独立视觉贡献。
* **一源三编（跨模型编译器）：** 底层维护结构化“审美原子（Atoms）”，按需编译为 **GPT Image**、**Nano Banana** 与 **Seedream** 的专属语法结构。
* **工程化开关：** 支持“贴纸透明底/白边模切”、“精确文字槽位”、“锁定参考图角色”等一键注入，贴近真实设计交付流。

---

## 2. 内容分类标签体系（Taxonomy）

将视觉特征拆解为四个正交维度，既用于列表页多维交叉筛选，也映射为 Prompt 配方槽位：

| 维度 | 字段名 | 核心作用 | 推荐一级 / 二级标签示例 |
| :--- | :--- | :--- | :--- |
| **1. 视觉流派与画风** | `style_lane` | 决定线条、光影与造型语言 | **平面图形：** 瑞士国际主义、包豪斯几何、孟菲斯波普、新粗野主义、扁平矢量<br>**插画绘本：** 赛璐璐厚涂、日系复古水彩、儿童绘本蜡笔、美式复古漫画、扁平肌理插画<br>**三维与潮玩：** 盲盒微缩 3D、粘土定格动画、低多边形（Low-Poly）、玻璃拟态、亚克力立牌 |
| **2. 材质与印刷工艺** | `medium_texture` | 决定表面触感与媒介质感 | **印刷纸品：** Riso 孔版印刷、丝网印刷、复古胶印网点、烫金压凹、牛皮纸肌理<br>**实体手作：** 羊毛毡、软陶粘土、折纸/剪纸分层、刺绣织物、搪胶玩具质感<br>**光影数字：** 磨砂亚克力、虹彩镭射、半透明果冻、颗粒噪点渐变 |
| **3. 构图与版式框架** | `composition_frame` | 决定画面空间与商业用途 | **IP 设定：** 角色三视图（Turnaround）、表情包九宫格、盲盒全套陈列、角色与道具拆解图<br>**平面版式：** 中心对称海报、瑞士网格排版、全出血背景、贴纸白边模切、微缩场景箱庭<br>**镜头景别：** 广角鱼眼俯拍、微距特写、等距轴测视角（Isometric）、对角线动感构图 |
| **4. 商业落地场景** | `use_case` | 帮用户按业务目标反查风格 | 品牌吉祥物 / IP 延展、包装与贴纸周边、社媒/文章封面、海报主视觉、桌面/手机壁纸 |

**补充视觉索引维度：**
* **主色板（Palette & Color Harmony）：** 提取每张图 Top 4 色值，支持按单色或配色关系（高饱和撞色、低饱和莫兰迪、双色 Riso 专色、暖色治愈）筛选。
* **视觉密度（Visual Density）：** 区分“极简高留白”与“繁复满版堆叠”。
* **参考图模式（Ref Mode）：** `纯文生图 (Text-to-Image)`、`单角色锁定重绘 (Character-Ref)`、`多图融合 (Multi-Ref)`。

---

## 3. 跨模型提示词适配规范（GPT / Nano Banana / Seedream）

不同模型在提示词结构、文字渲染与负向约束上存在明显差异，建议采用**“结构化原子存储 + 规则/模板编译”**：

| 维度 | GPT Image | Nano Banana | Seedream |
| :--- | :--- | :--- | :--- |
| **句式结构偏好** | **自然语言指令流（叙事 + 明确约束）**：用途与构图 → 主体细节 → 风格与材质 → 色彩光照 → 排除项 | **结构化分块 / 逻辑步骤**：主体定义 → 材质与工艺细节 → 环境与构图 → 正向纯净度与边界约束 | **高密度意象短语（支持中英双语）**：画风流派/基调 + 主体与动态 + 材质肌理 + 构图与光影 |
| **文字渲染写法** | 自然语言说明文案内容、字重与位置（如 `The title "SUMMER" in bold geometric sans at the top`） | 精确字符放入双引号并指定字体风格，避免大面积空白引发模型随意补全伪文字 | 双引号包裹中/英文短句，结合版式词（如 `海报主标题"夏日限定"，居中排版`） |
| **负向约束策略** | 句末简短排除水印、多余元素或冲突风格 | **优先正向肯定句**（如用 `clean solid background, generous margins` 替代 `no background clutter`），仅末尾保留少量强排除词 | 保持正向风格与画面纯净度描述，避免堆砌长串负向词导致语义稀释 |
| **参考图锁定写法** | 强调编辑保持：`Keep the character's identity, silhouette, and goggles from the reference image, re-render in...` | 明确多图角色分工：`Using the character from Image 1 and the texture/layout from Image 2...` | 明确保留特征与转换范围：`保持参考图中的角色形象与核心特征，将其转换为[目标画风/材质]...` |

---

## 4. 核心数据结构设计（JSON Schema）

每条配方沉淀一份标准元数据，前端根据所选模型与“工程开关”动态组装输出：

```json
{
  "id": "recipe_riso_isometric_01",
  "slug": "riso-print-isometric-ip",
  "title": "Riso 孔版双色叠印 · 等距微缩 IP",
  "tags": {
    "style_lane": ["扁平肌理插画", "孟菲斯波普"],
    "medium_texture": ["Riso 孔版印刷", "复古胶印网点"],
    "composition_frame": ["等距轴测视角", "微缩场景箱庭"],
    "use_case": ["海报主视觉", "包装与贴纸周边"]
  },
  "palette": ["#FF4D4D", "#1E3A8A", "#FACC15", "#FAF8F5"],
  "visual_density": "medium",
  "ref_mode": "character-ref",
  "recommended_model": "gpt_image",
  "benchmark_notes": {
    "gpt_image": "版式留白与几何边缘控制稳健，适合海报与周边延展",
    "nano_banana": "油墨颗粒与空间层次清晰，适合结合参考图做局部重绘",
    "seedream": "色彩张力与中英混排表现自然，适合快速出多版情绪稿"
  },
  "atoms": {
    "subject_slot": "a round-eared bee-cat mascot wearing oversized pilot goggles",
    "style": "risograph print aesthetic, flat geometric illustration",
    "material": "soy ink overprint texture, halftone dot grain, subtle cotton paper fiber",
    "lighting": "flat studio lighting, crisp two-tone ink overlap",
    "composition": "isometric diorama cutaway, centered framing, clean cream paper background with generous margins",
    "text_slot": "",
    "sticker_addon": "isolated on transparent background, clean white die-cut sticker border, no drop shadow",
    "ref_lock_en": "Keep the character's identity, head proportions, and pilot goggles from the reference image consistent.",
    "ref_lock_zh": "保持参考图中的角色身份、头部比例与飞行员护目镜特征不变。",
    "exclusions_en": "no watermarks, no blurry text, no realistic 3D glossy render",
    "exclusions_zh": "无水印，无模糊乱码，无写实立体高光渲染"
  },
  "templates": {
    "gpt_image": "{{REF_LOCK}}Create an illustration in {{STYLE}} featuring {{SUBJECT}}. Apply {{MATERIAL}} and {{LIGHTING}}. Use {{COMPOSITION}}{{TEXT_PART}}{{STICKER_PART}}. {{EXCLUSIONS}}",
    "nano_banana": "{{REF_LOCK}}Subject: {{SUBJECT}}.\nStyle & Material: {{STYLE}}, {{MATERIAL}}.\nComposition & Lighting: {{COMPOSITION}}, {{LIGHTING}}{{TEXT_PART}}{{STICKER_PART}}.\nConstraints: {{EXCLUSIONS}}",
    "seedream_zh": "{{REF_LOCK_ZH}}采用{{STYLE}}与{{MATERIAL}}，表现{{SUBJECT}}。{{COMPOSITION}}，{{LIGHTING}}{{TEXT_PART_ZH}}{{STICKER_PART_ZH}}。{{EXCLUSIONS_ZH}}"
  }
}