import type {
  CompilePromptOutput,
  NanoBananaCompilePromptInput,
  PromptSegment,
  SubjectPreset,
} from './types.js';

export function compileNanoBanana(
  input: NanoBananaCompilePromptInput,
  preset: SubjectPreset | undefined,
  defaultAction: string,
  defaultScene: string,
): CompilePromptOutput {
  const { style, mode, aspectRatio, overrides } = input;
  const { kernel } = style;
  const editing = mode === 'reference';
  const sticker = mode === 'sticker';
  const subject = input.subject.trim() || preset?.prompt || style.defaultSubject.trim();
  const action = (input.action ?? (editing ? '' : defaultAction)).trim();
  const scene = sticker ? '' : (input.scene ?? (editing ? '' : defaultScene)).trim();
  const typography = input.typography.trim() ? input.typography : '';
  const anchors = subject === preset?.prompt ? preset.anchorFeatures : undefined;
  const segments: PromptSegment[] = [];

  function add(kind: PromptSegment['kind'], label: string, description: string) {
    if (!description.trim()) return;
    const separator = segments.length ? '\n' : '';
    segments.push({ kind, label, text: `${separator}【${label}】${description}` });
  }

  const genre = kernel.genre.trim().replace(/^(?:横版|竖版|横幅|竖幅)/u, '') || '视觉作品';
  if (editing) {
    add('skeleton', '编辑目标', `将图 1 作为待编辑原图，只修改以下指定内容，输出画幅 ${aspectRatio}。`);
  } else {
    const deliverable = sticker ? '制作一枚独立贴纸' : `创作一张${genre}`;
    add('skeleton', '创作目标', `${deliverable}，画幅 ${aspectRatio}。`);
    add('subject', '画面主体', subject);
  }

  add('action', editing ? '指定动作' : '动作表情', action);
  add('scene', editing ? '指定场景' : '场景背景', scene);
  add('style', editing ? '转换材质' : '画风材质', kernel.styleAndMaterial);
  const composition = overrides?.composition?.trim() || kernel.compositionAndMargin;
  if (sticker) {
    add('composition', '构图', '贴纸主体居中，完整保留轮廓，四周留出裁切余量。');
  } else {
    add('composition', '构图与留白', editing ? overrides?.composition?.trim() ?? '' : composition);
  }
  add('lighting', '光影', overrides?.lighting?.trim() || (editing ? '' : kernel.lightingAndCamera));
  add('color', '色彩', overrides?.colorPalette?.trim() || (editing ? '' : kernel.colorPalette));

  if (typography) {
    add('typography', '画面文字', `逐字排印以下文案，保留行序、数字和标点，每行只出现一次，不印引号。\n“${typography}”\n禁止添加其他文字。`);
  } else if (!editing) {
    add('typography', '画面文字', '画面无任何文字。');
  }

  if (sticker) {
    const border = input.dieCutBorder ? '沿主体轮廓保留连续白色模切边，模切边属于贴纸主体。' : '保留干净完整的轮廓。';
    add('engineering', '透明交付', `${border}只描绘贴纸主体，不添加背景场景、底板或地面投影。`);
  }
  if (editing) {
    const identity = anchors?.join('、') ?? '主体身份、核心轮廓和原有外观特征';
    add('engineering', '保留原图', `保留图 1 的${identity}。未指定的姿势、场景、布局、光线和文字沿用原图，每轮集中修改一组要求。`);
  }
  const exclusions = sticker
    ? kernel.exclusions.split(/[、，]/).filter((item) => !/棋盘格|背景/.test(item)).join('、')
    : kernel.exclusions;
  add('exclusion', '约束', exclusions);

  const full = segments.map((segment) => segment.text).join('');
  return {
    segments,
    full,
    subjectText: subject,
    actionText: action,
    sceneText: scene,
    typoText: typography,
    charCount: full.length,
    maxRecommendedChars: null,
    isOverLimit: false,
    strippedTokens: [],
    warnings: [],
    recommendedSettings: {
      model: input.modelId,
      apiVersion: 'v1beta',
      aspectRatio,
      imageSize: typography || editing ? '2K' : '1K',
      thinkingLevel: typography || editing ? 'high' : 'medium',
      background: sticker ? 'transparent' : 'auto',
      mimeType: 'image/png',
      referenceImagesTip: editing
        ? '图 1 为待编辑原图；最多可混合 14 张参考图，其中物体参考最多 10 张、角色参考最多 4 张。'
        : '纯文生图无需参考图；需要参考时最多 14 张，其中物体参考最多 10 张、角色参考最多 4 张。',
    },
  };
}
