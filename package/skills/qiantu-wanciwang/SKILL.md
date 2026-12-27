---
name: qiantu-wanciwang
description: 千图万词王的画风图鉴与多模型提示词编译器，支持 Seedream 及后台开放的 GPT Image、Nano Banana 3。用户提到项目名称、站内画风或复制的出图指令时使用。
mcp-servers: [qiantu-wanciwang]
---

# 千图万词王

## 工具路由与工作流

- **启用边界**：只有用户明确提到「千图万词王」、站内画风 ID 或粘贴本站复制指令时才启用本 Skill。用户直接给出完整提示词且未指定千图万词王或画风时，直接调用 `GenerateImage`，不调用本 Skill 的 MCP 工具。
- **查找画风**：先调用 `list_styles` 按类目或关键词筛选，再用 `get_style` 读取完整提示词配置与同分类相近画风。列表默认按 `sortOrder` 排列；需要全站收藏热度时传 `sort: 'favorites'`，返回的 `favoriteCount` 是所有账号的收藏总数。
- **查询主体**：调用 `list_subjects` 获取当前开放的内置角色预设（默认 `seed` Seed娘科技偶像少女，可选 `trae` TRAE宝方块机器人），并在 `compile_prompt` 中通过 `subjectPresetId` 指定。`other`（其他主体）不会出现在 `list_subjects` 结果中，只随「其他」主体画风使用，不要单独传入。
- **编译画风**　在用户选择千图万词王的画风时，按 ID 读取 `get_style`，或先用 `list_styles` 查找，再调用 `compile_prompt`。通常默认按 Seedream 5.0 的海报模式编译。「其他」主体画风（`modelImages.gpt.other` 存在）只传 `model: 'gpt'` 与 `modelId: 'gpt-image-2.6-flare'`，不要传 `subjectPresetId` 或主体描述，服务端会自动采用该画风的默认主体与动作场景。
- **按模型交付**　用户请求 Seedream 出图时可将编译结果提交给 `GenerateImage`。用户选择 GPT Image 时传 `model: 'gpt'`，选择 Nano Banana 3 时传 `model: 'nano'` 与 `modelId: 'gemini-nano-banana-3'`。GPT Image / Nano Banana 均交付编译好的提示词和建议参数，TRAE 的 `GenerateImage` 无法执行这两类任务。
- **商业工作流与收藏**　通过 `list_workflows` 获取画风入口。登录后用 `save_recipe`、`list_recipes` 和 `remove_recipe` 管理收藏。同画风、模型版本和成品类型保留最新一条，上限 50 条。
- **打开界面**：需要展示风格库、创作台或我的收藏完整界面时调用 `show_app`。

## 剪贴板参数透传

用户从网页复制出图指令并粘贴发送时，消息通常只有一句话：“使用 GenerateImage 按「千图万词王」的 cel-shading-anime 画风生成图片，主体参考 seed。”；改过交付模式、文案或画幅时，才会追加“贴纸模式 / 文案「…」/ 画幅 1:1”等短句。

- `styleId` 取“的 <id> 画风”中的 ID；`主体参考 seed` 或 `主体参考 trae` 必须映射为 `compile_prompt.subjectPresetId`，消息中缺这句时使用默认 `seed`；Kitty 与 Hajimi 预设暂不开放选择。
- 其余短句映射为 `action`（动作表情）、`scene`（场景道具）、`mode`、`typography`、`aspectRatio`、`seedreamVersion` 等参数，不要把它们并进 `subject` 文本。
- 上述短指令用于 Seedream 出图，可按 `get_style → compile_prompt → GenerateImage` 执行。GPT Image 与 Nano Banana 3 的复制内容是编译好的提示词。

## Nano Banana 3 编译与边界规则

- **模型与交付**：固定使用 `model: 'nano'`、`modelId: 'gemini-nano-banana-3'`；只交付提示词与 `recommendedSettings`，不得调用 `GenerateImage` 冒充 Nano 出图。
- **分辨率与 Thinking**：普通草稿默认 `1K + medium`；带文案、细纹理或参考编辑建议 `2K + high`；4K / 8K 属高分辨率放大档位，不声称原生 8K，图像请求不传 `max_output_tokens`。
- **原生透明**：贴纸使用 `v1beta + background=transparent + PNG`，正文只描述主体与模切边，不注入白底、纯色底或棋盘格等冲突背景词；验收实际 Alpha 通道而非仅看 RGBA 模式。
- **参考与多轮编辑**：单次最多 14 张参考图（物体 ≤ 10、角色 ≤ 4），图 1 明确标为待编辑原图，每轮集中修改一组要求并保留未指定区域；角色一致性与左右空间关系仍需人工核对。
- **高级能力边界**：栅格分层、对象分割、直接放大、分层 SVG 与硬遮罩均需各自 API 任务和输入，本站普通编译不代表已执行；完整规范见 `docs/nano-banana-3.md`。

## Seedream 5.0 出图与边界规则

- **纯中文自然句与预算**：输出完整中文自然句（仅保留 `Riso`、`Kodak Vision3 500T`、`CCD`、`PVC`、`PNG`、`Alpha`、`Q版`、`IP` 等国际通用专业原词）；画幅、分辨率、`4K`、`8K`、`16:9`、`masterpiece` 等无效参数词由编译器剥离并通过 `recommendedSettings` 外置，不要手工拼回提示词。关注 `charCount` 与 `isOverLimit`，超过 300 中文字符时提醒精简主体或关闭非必要覆写。
- **纯文生图优先（解决 `GenerateImage` 无参考图能力）**：当前 `GenerateImage` 仅接受文本提示词、保存路径与尺寸，不接受参考图。实际调用 `GenerateImage` 出图时一律使用纯文生图模式（`poster` 或 `sticker`），禁止把图片 URL、本地文件路径或“以图1为准”写入最终提示词；所需角色外貌与锚点由 `list_subjects` / `get_style` / `compile_prompt` 动态返回，不在对话中套用未指定的旧角色特征。
- **多图参考转绘仅用于外部工具提示词**：仅当用户明确索要用于外部多图参考平台的重绘提示词（且不调用 `GenerateImage`）时，才使用 `mode: 'reference'`；5.0 连续重绘建议 ≤ 3 轮，多轮像素级保持为 5.5 强化能力。
- **贴纸模式**：5.0 默认纯白干净背景与可选白色模切描边，避免灰白棋盘格；原生 Alpha 透明通道为 5.5 专属能力，发送至 `GenerateImage` 时统一使用 5.0 纯白底安全输出。
- **精准文案**　编译器逐字保留画面文案。5.0 推荐单行简短主标题，超过 10 字或含换行时提示边界。多层小字可试 5.5 或在出图后排版。

## 交付与诚实边界

- **结果展示与环境说明**：`GenerateImage` 成功后必须在回复中直接展示图片，不要只返回路径或复述提示词；若环境限制无法生图，直接说明原因而不要求用户自行复制提示词。
- **场景与参数忠实**：用户明确指定了场景背景（如雨夜街景）时予以保留；仅 Seedream 5.0 贴纸模式默认纯白底，Nano Banana 3 贴纸按透明参数交付；所有画风列表与提示词配置以工具返回为准，不编造数据。
- **同条件画风对比**：未传 `action` / `scene` 时，编译器按主体使用统一默认值：SEED娘为自然微笑与浅灰影棚，TRAE宝为自然站立与开发者桌面；不要自行改用 `style.kernel.actionAndExpression` / `sceneAndProps`，这两个字段仅是当前画风的推荐值，只有用户明确选择“画风推荐”或提出对应要求时才传入。
- **状态诚实原则**：`assetStatus: 'draft'` 表示预览图仍为占位素材，不得声称其为 Seedream 5.0 实测样图；只说明“按 Seedream 5.0 规范编译”，不声称已确认底层实际生图模型。
