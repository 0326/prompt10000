# 千图万词王 · GPT Image 适配方案

2026-12-13 · 基于本地源码、内置画风编译结果和 OpenAI 官方文档。本文是设计评估，示例尚未用 GPT Image 出图验证。

**后台配置可展示的模型，前台默认只显示 Seedream。** 管理员在「模型管理」开启 GPT Image 后，用户可在创作台切换模型，同一份画风、主体和文案按目标模型重新编译。Seedream、GPT Image 与 Nano Banana 3 均通过同一入口完成编译、复制与收藏；Nano Banana 3 的专属规则见 [独立规范](./nano-banana-3.md)。站内直接出图可独立上线。

OpenAI 在 2026 年 11 月 4 日发布了 GPT-Image-2.6。建议用 `gpt-image-2.6-flare` 快速试画风，用 `gpt-image-2.6-sunburst` 评估精细排版、角色保留和复杂编辑。两者共用一套提示词规则，便于固定其他变量做对照。见 [API 更新记录](https://developers.openai.com/api/docs/changelog)、[Flare](https://developers.openai.com/api/docs/models/gpt-image-2.6-flare) 和 [Sunburst](https://developers.openai.com/api/docs/models/gpt-image-2.6-sunburst)。

## 1. 后台模型管理与前台切换

### 后台配置

在「网站内容管理」加入「模型管理」页签，列出 Seedream、GPT Image、Nano Banana 等已登记的模型家族。管理员可以启用或停用家族、调整显示顺序、勾选可用版本并设置家族内的默认版本。默认配置只启用 Seedream，保留 5.0 和 5.5 两个版本，初始选择 5.0。[现有内容管理页](../web/pages/AdminPage.tsx#L233)

| 配置项 | 存储字段 | 规则 |
| --- | --- | --- |
| 模型家族 | `model` | 复用 `seedream`、`gpt`、`nano` 等稳定标识，每个家族一条记录 |
| 前台展示 | `enabled` | 启用后，前台展示该家族下已接入的可用版本 |
| 显示顺序 | `imageModels` 数组顺序 | 后台上移或下移后按同一顺序在前台显示 |
| 可选版本 | `versions` | 从代码登记的版本中勾选。已启用家族至少选择一个可编译的版本 |
| 默认版本 | `defaultVersion` | 从已勾选版本中选择，新打开该家族时使用 |

下面是管理员同时启用 Seedream 和 GPT Image 后的配置示例。Nano Banana 3 已登记，可在后台启用并上传样图后开放。

```json
{
  "imageModels": [
    {
      "model": "seedream",
      "enabled": true,
      "versions": ["5.0", "5.5"],
      "defaultVersion": "5.0"
    },
    {
      "model": "gpt",
      "enabled": true,
      "versions": ["gpt-image-2.6-flare", "gpt-image-2.6-sunburst"],
      "defaultVersion": "gpt-image-2.6-flare"
    },
    {
      "model": "nano",
      "enabled": false,
      "versions": ["gemini-nano-banana-3"],
      "defaultVersion": "gemini-nano-banana-3"
    }
  ]
}
```

代码维护模型与版本的登记表，提供显示名称、编译器，以及各出图通道与任务支持的参数。后台只保存展示配置。模型家族会在至少有一个版本完成编译接入后变为可启用，GPT Image 首期可以启用为提示词导出。实际出图能力由所用通道确定，参考图、透明底等选项也按具体版本和任务判断。

`imageModels` 存入现有 `SiteContent` 的 `site_content.payload`。后台沿用 `PUT /api/admin/content` 和 `save_site_content`，前台通过 `GET /api/content` 和 `read_site_content` 加载。旧内容缺少字段时补 Seedream 默认配置。旧客户端保存时若省略该字段，服务端保留已存配置。保存时校验重复家族、未知版本、默认版本归属及至少一个可用家族。改分类 ID、编辑画风和上传样图后仍应读到完整模型配置。[内容校验](../shared/schema.ts#L52) · [服务端保存](../server/content.ts#L108) · [后台分类 ID 更新](../web/pages/AdminPage.tsx#L105)

### 前台行为

| 已开放的家族 | 创作台展示 |
| --- | --- |
| 只有 Seedream，包括旧内容和新站默认配置 | 显示 Seedream 及其可用版本，省略模型家族切换 |
| 只有一个其他家族，由后台明确启用 | 显示该家族及其可用版本 |
| 两个或更多家族 | 按配置顺序显示切换控件，如「Seedream / GPT Image」。新开创作台时优先选已开放的 Seedream，其次选第一个可用家族 |

家族下有多个可用版本时再显示版本选择。首次进入家族时选后台配置的默认版本，往返切换时恢复本次编辑选择的版本和高级参数。主体、动作、场景、画风、文案、画幅和交付形式由同一套表单收集。切换家族或版本后，用原始输入重新编译并刷新预览、警告和参数。画面文字的数字、标点和换行按原文保留。质量档、规划强度等高级设置按模型显示。

用户选择参考或编辑任务时才填写图片和用途。切换后遇到目标通道不支持的要求，例如纯文本生成透明贴纸，界面保留用户的选择并给出可用方案，等用户确认后再改变交付条件。直接出图按钮随通道能力展示。

后台保存后，同一会话从返回的内容刷新配置。其他会话重新加载时读取最新配置。当前草稿、旧链接或收藏指定的模型停用后，创作台提示用户选择可用模型再编译，并保留已填的内容。收藏中可继续查看和复制原提示词。

## 2. 先处理三个会改变画面的问题

| 项目里能复现的情况 | 影响 | 改造后的处理 |
| --- | --- | --- |
| [文案经过通用清洗](../shared/catalog.ts#L570)，两行 `4K 放映夜`、`16:9，限时入场！` 变成一行 `放映夜 限时入场！` | 提示词丢掉活动信息。瑞士网格画风还会把标题统一指定为居中 | 将要印在图上的原文与出图指令分开，保留大小写、符号、空格和换行。文字位置跟随版式或用户指定 |
| [海报和转绘共用动作、场景默认值](../shared/catalog.ts#L607)。Riso 默认场景带接触影，画风要求无投影。换成横幅后体裁仍写竖版 | 画面同时收到互相冲突的要求。只改材质也可能改变姿势或场景 | 对照模式保留统一主体、动作和背景，拆出光影属性。方向由画幅生成。编辑时未指定的部分沿用原图 |
| [创作台复制](../web/pages/PromptWorkbenchPage.tsx#L557) 调用 [强制 5.0 的重编译](../web/generation.ts#L52)，出图短指令优先用预设名 | 预览和复制可能不一致。保留预设关键词的自定义角色修改也可能丢失 | 原文复制直接取本次编译的 `full`。自定义主体优先。只在用户明确选择 TRAE 兼容导出时运行对应转换 |

**本地基线**　使用内置 Seed娘、默认动作和场景、空文案、各画风默认比例，以 5.0 编译全部 25 套。海报均未触发 300 字预警，参考图转绘 25 套全部触发。7 套带 IP 预览路径，25 套的 `assetStatus` 都是 `draft`。统计范围限于内置数据。现有 [9 个测试](../tests/core.test.ts) 均通过。

## 3. 推荐的提示词结构

[OpenAI 图像提示指南](https://developers.openai.com/api/docs/guides/image-prompting?model=gpt-image-2.6)允许短句、段落、分节或结构化写法。建议保留中文，简单任务用短句，复杂任务按下表组织。顺序和字段是本项目的设计选择，空段省略，不要求用户填满表单或写英文 JSON。

| 提示词段落 | 复用的项目数据 | 补充规则 |
| --- | --- | --- |
| 要做什么图 | `mode`、`kernel.genre`、`aspectRatio` | 写用途、横竖幅和交付形态。宽高像素由参数指定 |
| 场景与主体 | `scene`、`subject`、`action`、预设特征 | 写清谁在什么环境、做什么、视线和动作。用户未选择“画风推荐”时维持对照条件 |
| 构图与留白 | `compositionAndMargin`、`overrides` | 说明景别、占比、对齐、裁切边界、留给文字的位置。标题不再一律居中 |
| 画风与可见细节 | `styleAndMaterial`、`lightingAndCamera`、`colorPalette` | 用网点、纤维、硬边阴影等可观察特征。注明色板作用范围，避免覆盖角色固有色 |
| 画面文字 | 兼容 `typography`，可选 `textBlocks[]` | 每块保存原文、位置、字形、层级及出现次数。用引号标明原文，说明不加其他字。区分无字、预留空位、原样保留已有字 |
| 参考与编辑 | 可选 `references[]`、`change[]`、`preserve[]` | 编辑时把图号和用途提到开头，逐项写只改什么、保留什么。迭代时带上上轮结果和关键保留项 |
| 排除项 | `kernel.exclusions` | 只保留与当前任务有关的限制。分清角色已有标志和额外水印，避免“保留 C 形标志”与“禁止一切标志”冲突 |

**输入优先级**　先保留用户明确指定的内容与锁定项，出现直接冲突就提示用户处理。再使用当前任务和对照模式的默认值，最后才补画风建议。记录字段来自默认值、画风推荐还是手动输入，区分“未填”和“主动清空”。切换模型不改原始表单。无需额外调用语言模型改写。

### 海报 · swiss-grid

此例选择“画风推荐”的场景与动作，并把标题放到右上方。画布为 3:4，文案中的 16:9 属于要印出的内容。下面是建议的项目内部 `compile_prompt` 输入，字段尚待实现。

```json
{
  "model": "gpt",
  "modelId": "gpt-image-2.6-sunburst",
  "styleId": "swiss-grid",
  "mode": "poster",
  "subjectPresetId": "seed",
  "action": "正面从容微笑，姿态利落",
  "scene": "冷白网格版面与包豪斯色块装饰",
  "aspectRatio": "3:4",
  "textBlocks": [
    { "text": "4K 放映夜", "position": "右上第一行", "style": "粗黑无衬线大字", "count": 1 },
    { "text": "16:9，限时入场！", "position": "右上第二行", "style": "较小的常规黑体", "count": 1 }
  ]
}
```

编译后给用户复制的中文提示词可以写成下面这样。

```text
为放映活动设计一张 3:4 竖版海报。采用瑞士国际主义十二栏网格，背景冷白。
主体是紫发青梢、单侧高马尾的科技偶像少女，紫瞳，戴紫青圆环发饰。穿带紫青 C 形标志的白色短上衣，配白色工牌、渐变宽袖套、不对称百褶裙、紫白中筒袜和拼色高帮鞋。正面从容微笑。
角色全身放在左下方，右上方留给两行文字。标题左边缘与下方色块沿同一条栏线对齐。
背景用红、蓝、黄几何色块，保留角色原有紫青配色。均匀平光，边缘清晰。
右上方第一行用粗黑无衬线大字写“4K 放映夜”，第二行用较小的常规黑体写“16:9，限时入场！”。
两行各出现一次，逐字保留数字、空格和标点，不印引号。不要增加其他文案或水印。
```

建议参数为 `gpt-image-2.6-sunburst`、`1152x1536`、`quality=high`、`complexity=high`、`output_format=png`。检查文字时逐行核对。严格指定字体或要求绝对准确的印刷稿可选“预留空位”，后期排字。

### 贴纸 · flat-vector-sticker

以下是一条完整的 Image API 生成请求体示例。白色模切边属于贴纸主体，外侧才透明。无场景时不要注入浅灰影棚和地面接触影。

```json
{
  "model": "gpt-image-2.6-flare",
  "prompt": "制作一枚单独的扁平插画贴纸。紫发青梢、单侧高马尾的科技偶像少女戴紫青圆环发饰，穿带紫青 C 形标志的白色短上衣、渐变宽袖套和不对称百褶裙，眨眼比耶。粗描边，闭合纯色块，明快四色，均匀平光。全身居中，完整露出鞋子和发饰，四周留白约 10%。角色外沿保留连续白色模切边，白边以外完全透明。不要添加底板、棋盘格、投影、文字或水印。",
  "size": "1024x1024",
  "quality": "medium",
  "background": "transparent",
  "output_format": "png"
}
```

### 参考转绘 · wool-felt-stopmotion

示例假定已提供两张图。只有图 1 时，用画风库中的针毡纤维描述代替图 2。没有底图时，输出待补图清单，禁止发起依赖该图的编辑请求。

```text
将图 1 的角色改成手作针毡羊毛毡质感。图 1 是待编辑原图，图 2 仅供参考羊毛纤维和针刺纹理。
只改变角色表面的材质。沿轮廓表现短而细的绒毛，衣物边缘可见细小的针刺压痕，明暗服从图 1 的光源。
保持图 1 的面部、发饰、服装配色和标志、头身比例、姿势、机位、裁切与背景不变。
不要引入图 2 的角色、道具或文字。
```

先试 `gpt-image-2.6-sunburst`。只改局部时可对比 `complexity=low` 和默认值。若交付要求某区域像素完全一致，用原图合成并校验，单靠提示词无法保证。见[编辑与保留细节指南](https://developers.openai.com/api/docs/guides/image-prompting)。

## 4. 编译器、界面和数据改造

### P0 · 开放配置、编译、复制和恢复

1. **共用模型配置解析。** 补充 `SiteContent` 与运行时校验，从同一份登记表和展示配置得到前台可选家族、版本和默认值。后台保存、前台读取、创作台、图鉴快捷入口与 MCP 显式选模型都使用该结果。后台可以列出待接入的家族。
2. **统一编译入口。** 按 `model` 区分输入和输出。Seedream 配 `seedreamVersion`，GPT Image 配具体 `modelId` 及 GPT 参数。保留 `compilePrompt` 作为入口，先解析共享画风与用户输入，再分派到 `compileSeedream` 或 `compileGptImage`。复用 `segments`、`full`、`warnings` 和 `recommendedSettings`。[编译类型](../shared/types.ts#L74) · [现有编译器](../shared/catalog.ts#L607)
3. **按模型校验与生成。** 逐字文案在共享输入层按原文传递。Seedream 的通用清洗只作用于描述类字段，300 字、短标题和轮次提醒属于 Seedream 分支。GPT Image 添加缺图、画幅冲突和透明格式校验，预览保留段落换行。海报和贴纸均可按通道能力选择纯文生成、参考生成或编辑原图。旧 `mode: "reference"` 继续识别，迁移时保留原转绘意图。
4. **同步 MCP 入参和返回值。** `compile_prompt` 返回具体目标、参数、提示词和所需图片。旧请求未传模型时兼容 Seedream 5.0。显式指定家族时从该家族的已开放版本选择，未填版本则采用其默认版本。停用、未知或错配的目标返回清楚的原因。同一个编译器可在后台用于预览未开放的已接入版本。[MCP 输入](../server/main.ts#L74) · [工具输出](../server/main.ts#L335)
5. **打通操作入口。** 创作台按配置显示模型，模型状态独立于共用表单。图鉴快捷入口使用已选的可用模型，首次快捷操作沿用前台默认。GPT Image 提供「复制提示词」「复制参数」，附图请求列出编号与用途。有完整输入时可导出符合 API 字段的请求体。[创作台](../web/pages/PromptWorkbenchPage.tsx#L154) · [图鉴快捷收藏](../web/pages/StyleGalleryPage.tsx#L146)
6. **保存并恢复配方。** 现有收藏按画风去重。改按画风、家族、版本、成品及用图方式区分，保留 50 条上限。保存原始输入、模型参数和编译快照，「继续编译」以配方 ID 恢复。历史记录缺少模型时按旧默认读取。已有 `gpt` 或 `nano` 标签但缺版本时显示「版本未知」，补 5.0 只适用于 Seedream。调整 `compiledPrompt` 的 1200 字校验，同步前端、MCP 和存储。[收藏逻辑](../server/main.ts#L159) · [前端收藏状态](../web/app.tsx#L44) · [继续编译入口](../web/pages/MoodboardPage.tsx#L86)
7. **按通道提供导出和出图。** 网页当前通过剪贴板交付，TRAE Skill 使用文本生图工具。GPT Image 首期工作流在编译与导出完成后结束。后续通道明确支持目标版本和参数时，可新增执行入口。同步源码与发布包 Skill、工作流入口及发布描述。[剪贴板实现](../web/main.ts#L246) · [技能源文件](../skills/qiantu-wanciwang/SKILL.md) · [发布包技能](../package/skills/qiantu-wanciwang/SKILL.md#L14)

### P1 · 做可信的同条件对比

[server/content.ts](../server/content.ts#L95) 目前按画风和 `ip/case` 读取图片。可先沿用现有预览并标注来源。要并排比较模型时，新增样本记录，保存画风、主体、具体模型、提示词版本、参考图标识、参数、图片和审核状态。联动后台、预览和对比组件。已有 `seedream-verified` 仅代表原来源，GPT 样本独立审核。

### 可选 · 站内直接出图

新增独立的服务端执行入口。将配方的 `modelId` 映射到请求体 `model`，将 `full` 映射到 `prompt`，再按白名单传出图参数。纯文本使用 [POST /v1/images/generations](https://developers.openai.com/api/reference/resources/images/methods/generate)，带参考图或编辑原图使用 [POST /v1/images/edits](https://developers.openai.com/api/reference/resources/images/methods/edit)。JSON 编辑请求用 `images` 按顺序传 1–16 张图，每张提供 `file_id` 或 `image_url`。输入图的用途写进提示词，2.6 编辑省略 `input_fidelity`。两端点的提示词上限均为 32,000 字符，这是 API 校验值，日常提示词仍宜精简。

仅在[服务端读取密钥](https://developers.openai.com/api/reference/overview)，设置账号权限、额度与重复提交保护。普通用户参考图应单独管理，不要复用公开图鉴上传接口。编译、复制、收藏不触发生图。保存时避免把密钥、临时地址或大段图片 Base64 写进配方。

## 5. GPT Image 2.6 静态位图参数

以下是 [OpenAI 出图参数](https://developers.openai.com/api/docs/guides/image-generation) 和 [2.6 提示指南](https://developers.openai.com/api/docs/guides/image-prompting) 对本项目最相关的部分。首期可以只开放 PNG、JPEG 和 WebP。

| 字段 | 支持值与建议 |
| --- | --- |
| `size` | `auto` 或像素宽高。两边均为 16 的倍数，长短边比不超过 3，最长边不超过 3840，总像素 655,360 至 8,294,400 |
| `quality` | `auto / low / medium / high / xhigh / max`，控制渲染细节。草稿可选 low，小字先比较 medium 和 high |
| `complexity` | `low / medium / high`，控制绘制前规划，缺省 high。版式关系不对时固定 quality 再比较此项 |
| `background` | `auto / opaque / transparent`。透明时选 PNG 或 WebP，并检查解码后的实际透明像素。纯白背景仍要在正文写明白色 |
| `output_format` | 首期 `png / jpeg / webp`。仅 JPEG 和 WebP 使用 `output_compression`。SVG、GIF 和标注编辑可独立评估 |

下表按项目已有的八种画幅各选了一组等比例尺寸，可作为第一版预设。

| 画幅 | 3:4 | 1:1 | 16:9 | 4:3 | 9:16 | 2:3 | 3:2 | 21:9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| size | 1152x1536 | 1024x1024 | 1536x864 | 1536x1152 | 864x1536 | 1024x1536 | 1536x1024 | 1792x768 |

## 6. 新增画风与验收

### 新增画风

1. **录入一套共享画风。** 落在现有 `StyleAestheticKernel`。例如「蓝晒印相」的材质写成「普鲁士蓝单色、亮部露出纸白、边缘有轻微显影不均」，场景和动作作为可选推荐项。[后台提示词配置](../web/pages/AdminPage.tsx#L384)
2. **按模型预览和验证。** Seedream 用自然语言组织主体、动作与场景，精简修饰。GPT Image 以用途、构图、可见细节和必要限制组织提示词，参考转绘标明图的用途与要保留的内容。对同一画风固定主体、动作、场景、画幅和参考图，在两个已接入模型上评估关键视觉特征。样图记录实际模型与版本。[Seedream 提示词指南](https://console.volcengine.com/ark/region%3Acn-beijing/docs/seedream-4-0-5-0-prompt-guide) · [GPT Image 提示词指南](https://developers.openai.com/api/docs/guides/image-prompting?model=gpt-image-2.6)
3. **按实测补少量覆写。** 某个模型反复漏掉关键特征时，在该画风下记录对应版本、覆写和测试条件。新增画风流程可沉淀为项目维护 Skill，供编辑与 Agent 录入、编译预览和检查样图。创作台直接调用编译器。

### 功能验收

- **默认展示**　旧内容或新站无模型配置时前台只显示 Seedream，默认 5.0，原 5.5 版本仍可选。单家族时无切换控件。
- **后台配置与切换**　启用 GPT Image 后显示两个家族，切换时按所选版本重新编译并显示对应参数。验证排序、默认版本、关闭 GPT Image 后的展示和旧收藏读取，以及改分类、更新画风、上传样图后的配置持久化。
- **接入校验**　验证 Nano Banana 3 可复用同一套配置完成编译、复制和收藏，停用或缺样图时不可在前台选择。提交重复家族、未知版本、停用版本和不匹配的默认版本时返回明确错误。
- **兼容性**　现有 9 个测试继续通过。核对 25 套画风的默认 Seedream 输出、旧配方、旧比例和旧 MCP 调用。对照本方案列出的修复逐项验收输出差异。
- **提示词完整性**　用上面的瑞士海报核对两行原文及位置。切换模型再切回，文案、主体修改和覆写仍在。网页预览、原文复制、MCP 输出和收藏快照一致。
- **参数与图片**　覆盖八个比例、透明加 JPEG、缺底图、两张图调换顺序、白边开关。用 1201 字的 GPT 配方验证保存恢复。相同画风的两个模型可分别收藏。
- **出图效果**　选瑞士网格双行标题、Riso 双色、透明贴纸、羊毛毡转绘、胶片横幅五组。先固定输入和参数，对比 Flare 与 Sunburst。再固定模型，仅改变提示词结构。每组重复出图，核对文字、版式、身份特征、透明边缘、非目标区域变化，记录可用率、耗时与每张合格图成本。通过实测后再增加模型专属画风修正。
