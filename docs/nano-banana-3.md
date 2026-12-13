# 千图万词王 · Nano Banana 3 提示词与 API 规范

2026-12-13 · 基于 Google 官方模型页、Gemini API 图像生成文档、发布说明与模型卡。本文中的高级能力描述不代表本站已提供对应执行入口；本站当前交付编译后的提示词、建议参数与配方。

## 1. 模型定位与项目接入

- **正式模型 ID：** `gemini-nano-banana-3`，站内家族标识为 `nano`，显示名为 Nano Banana 3。
- **发布与可用性：** Google 于 2026 年 12 月 8 日发布，支持 Gemini API 与 Google AI Studio；不同产品的高级能力可能分批开放。
- **输入与输出：** 支持文本、图片和视频输入，输出图片与文本。本站当前编译海报、透明贴纸和参考图转绘提示词，不直接执行 Gemini API 请求。
- **开放方式：** 管理员在「模型管理」启用 Nano Banana 3，并上传 Nano 样图后，前台才允许切换；旧内容仍默认只开放 Seedream。
- **TRAE 边界：** `GenerateImage` 不是 Nano Banana 3 执行通道。请求 Nano 时只交付提示词与 `recommendedSettings`，不得声称已由 Nano 出图。

官方依据：[模型页](https://ai.google.dev/gemini-api/docs/models/gemini-nano-banana-3) · [发布说明](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/)。

## 2. 提示词编译规范

Nano Banana 3 能理解自然语言与多轮编辑指令。简单任务用连贯短句，复杂任务按以下顺序组织，空段省略：

| 段落 | 规则 |
| --- | --- |
| 创作 / 编辑目标 | 先写作品类型与用途；编辑时明确图 1 是待编辑原图，只改指定内容 |
| 主体、动作与场景 | 写清可见特征、空间关系和动作；贴纸模式不注入场景 |
| 画风与材质 | 使用粗网点、纤维、硬边阴影等可观察特征，避免只写「高级感」 |
| 构图、光影与色彩 | 指定景别、占比、留白、光源方向与色板；品牌色可直接给 HEX |
| 画面文字 | 保留原文、行序、数字与标点，说明位置、字体特征和出现次数 |
| 保留项与约束 | 编辑时列清身份、姿势、布局、光线和文字中哪些必须保持不变 |

不要堆砌互相冲突的背景要求。透明贴纸由 API 参数负责 Alpha，正文只描述主体与模切边；不要写「白底」「纯色底」「棋盘格」，避免模型把背景或灰白方块画进 RGB 像素。

### 海报示例

```text
【创作目标】创作一张瑞士网格海报，画幅 3:4。
【画面主体】紫发青梢、单侧高马尾的科技偶像少女，穿蓝白服装。
【构图与留白】主体位于左下，右上保留标题区，文字与几何色块沿十二栏网格对齐。
【画风材质】冷白纸面，包豪斯红蓝黄色块，粗体无衬线构成。
【画面文字】右上第一行写“4K 放映夜”，第二行写“16:9，限时入场！”。逐字保留数字、空格和标点，每行只出现一次，不印引号。
```

建议参数：`model=gemini-nano-banana-3`、`aspectRatio=3:4`、`imageSize=2K`、`thinkingLevel=high`、`background=auto`、`mimeType=image/png`。

### 参考图转绘示例

```text
【编辑目标】将图 1 作为待编辑原图，只把角色表面转换成手作针毡羊毛毡材质。
【转换材质】短而细的绒毛沿轮廓生长，衣物边缘有细小针刺压痕。
【保留原图】保留图 1 的面部、发饰、服装配色、头身比例、姿势、机位、裁切、背景和主光方向。未提及区域不变。
```

多轮编辑优先携带上一轮结果或 `previous_interaction_id`，每轮集中修改一组要求。角色一致性仍非绝对，正式交付需与原图对照。

## 3. 标准出图参数

本站 `recommendedSettings` 使用 TypeScript camelCase；在 Interactions API 中分别映射到 `response_format.image_size`、`response_format.aspect_ratio`、`response_format.background`、`response_format.mime_type` 与 `generation_config.thinking_level`。

| 本站字段 | 支持值与默认建议 |
| --- | --- |
| `model` | 固定 `gemini-nano-banana-3` |
| `apiVersion` | 本站统一建议 `v1beta`，覆盖透明、8K 与高级任务；普通 1K / 2K 生成不都强制要求 beta |
| `aspectRatio` | 使用参数控制画幅。Nano Banana 3 支持 14 种比例；本站表单当前开放 3:4、1:1、16:9、4:3、9:16、2:3、3:2、21:9 |
| `imageSize` | `1K / 2K / 4K / 8K`，缺省 1K。普通草稿用 1K；带文案、细纹理或参考编辑优先 2K；4K / 8K 用于高分辨率交付 |
| `thinkingLevel` | `minimal / medium / high`，默认 medium。普通生成沿用 medium；密集排版、复杂编辑与分层可用 high；Thinking 不可完全关闭 |
| `background` | `auto / opaque / transparent`。透明输出必须为 RGBA PNG，不能与 JPEG 搭配 |
| `mimeType` | 本站统一建议 `image/png`，便于检查文字、边缘与 Alpha |

官方发布说明区分**原生 1K / 2K 输出**与**最高 4K / 8K 放大**，不得把 8K 档位宣称为原生 8K 细节。图像生成不要设置 `generation_config.max_output_tokens`；它既不限制图片计费，也可能导致请求不完整或失败。

API 依据：[Nano Banana 图像生成文档](https://ai.google.dev/gemini-api/docs/image-generation?model=gemini-nano-banana-3)。

## 4. 参考图、透明与高级任务

| 能力 | 规范与边界 |
| --- | --- |
| 多图参考 | 单次最多 14 张：最多 10 张物体参考、4 张角色参考。按上传顺序编号并写明分工，不把「图 1」只写在提示词里却漏传图片 |
| 原生透明 | `v1beta` + `background=transparent` + PNG。编辑 RGBA PNG 时仍需显式要求 transparent 以保持 Alpha |
| 图层拆分 | `task=svg_layering` 不是栅格图层拆分；栅格拆分返回 3–6 个全画布 PNG，Layer 0 为补全背景，其余为透明前景层。保持原比例和坐标，复杂任务用 high |
| 对象分割 | 可提取一个或多个对象为透明 RGBA PNG；拥挤场景可配合视觉标记，并说明保持原画布位置还是居中独立素材 |
| 直接放大 | `task=upscale`，输入 1–14 张图片且不附加用户文本；不要传 aspectRatio，输出保持原比例。1K 不能直接放大到 8K，应先到 2K |
| 分层 SVG | `task=svg_layering` 返回自包含 SVG（可编辑 `<text>` / `<g>`）和 PNG 预览；仅单轮，不支持搜索工具，不能沿用 previous interaction |
| 硬遮罩编辑 | 原图与二值 PNG mask 尺寸必须一致；白色区域可编辑，黑色区域保留。普通提示词编辑不等同于像素级硬遮罩保证 |

透明文件验收不能只看 RGBA 模式：检查 Alpha 最小值与最大值，并叠到深浅背景上检查边缘。计算紧凑边界或切 sprite 时，可将 `alpha < 16` 视为空像素，避免 1–5 的微量残留影响结果。

## 5. 编译器默认策略

- 普通海报或无字作品：`imageSize=1K`、`thinkingLevel=medium`、`background=auto`。
- 带画面文案或参考编辑：`imageSize=2K`、`thinkingLevel=high`。
- 贴纸：`apiVersion=v1beta`、`background=transparent`、`mimeType=image/png`，剥离场景和冲突背景排除词。
- 所有模型共享原始表单；切换到 Nano 不修改主体、动作、文案、画幅和覆写。
- 收藏通过 `model=nano` 与 `modelId=gemini-nano-banana-3` 恢复版本，不能误补 Seedream 版本字段。

## 6. 验收与安全边界

1. **文字：** 1K 小字仍可能模糊，长段落和整页文字可能渲染不佳；先用 2K / high，并逐行核对。严格印刷稿可生成无字底图后排版，或评估分层 SVG。
2. **一致性：** 角色、左右空间关系与局部编辑并非每次完美；检查身份锚点、非目标区域和姿势是否意外保留或改变。
3. **高级能力：** 分层、SVG、放大与硬遮罩需按任务单独调用和验收，不能因模型支持就声称本站普通编译请求已经执行这些任务。
4. **溯源：** 生成图片包含 SynthID；Google 同时提供 C2PA 内容凭证能力。保留可用的来源与编辑历史信息，不把移除溯源信息作为交付目标。
5. **权利与安全：** 仅上传有权使用的参考图，遵守 Google 生成式 AI 使用政策；模型卡仍提示幻觉、超时、局部指令遗漏等限制。

限制依据：[Nano Banana 3 模型卡](https://deepmind.google/models/model-cards/nano-banana-3/)。
