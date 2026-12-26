import { describe, expect, it } from 'vitest';
import { CATEGORY_OPTIONS, DEFAULT_TRAE_ACTION_AND_EXPRESSION, STYLE_ITEMS, compilePrompt, getSubjectPreset } from '../shared/catalog.js';
import { getAvailableImageModels, getConfiguredImageModel, NANO_BANANA_MODEL_IDS } from '../shared/image-models.js';
import { getRecipeModelVersion, parseStoredState, recipeInputSchema, siteContentSchema } from '../shared/schema.js';
import type { ImageModelConfig, PromptInput } from '../shared/types.js';
import { createRecipeInput } from '../web/generation.js';
import { pickImageModelFamily } from '../web/image-model-availability.js';

const catalog = { categories: CATEGORY_OPTIONS, styles: STYLE_ITEMS };
const gpt: ImageModelConfig = {
  model: 'gpt',
  enabled: true,
  versions: ['gpt-image-2.6-sunburst'],
  defaultVersion: 'gpt-image-2.6-sunburst',
};
const seedream: ImageModelConfig = {
  model: 'seedream',
  enabled: true,
  versions: ['5.0'],
  defaultVersion: '5.0',
};

describe('模型展示配置', () => {
  it('默认优先选中 GPT Image，其次 Seedream', () => {
    const options = getAvailableImageModels([seedream, gpt]);
    expect(pickImageModelFamily(options)?.model).toBe('gpt');
    expect(pickImageModelFamily(options, 'seedream')?.model).toBe('seedream');
    // gpt 未配置时回落到 Seedream
    expect(pickImageModelFamily(getAvailableImageModels([seedream]))?.model).toBe('seedream');
  });

  it('兼容旧内容并默认只展示 Seedream', () => {
    const content = siteContentSchema.parse(catalog);
    const models = getAvailableImageModels(content.imageModels);

    expect(models.map((family) => family.model)).toEqual(['seedream']);
    expect(models[0]?.defaultVersion.id).toBe('5.0');
    expect(models[0]?.versions.map((version) => version.id)).toEqual(['5.0', '5.5']);
    expect(getConfiguredImageModel(content.imageModels, 'gpt')).toBeUndefined();
  });

  it('遵循展示顺序、已开放版本和默认版本', () => {
    const content = siteContentSchema.parse({ ...catalog, imageModels: [gpt, seedream] });

    expect(getAvailableImageModels(content.imageModels).map((family) => family.model)).toEqual(['gpt', 'seedream']);
    expect(getConfiguredImageModel(content.imageModels, 'gpt')).toEqual({
      model: 'gpt',
      modelId: 'gpt-image-2.6-sunburst',
    });
    expect(getConfiguredImageModel(content.imageModels, 'gpt', 'gpt-image-2.6-flare')).toBeUndefined();
    expect(getConfiguredImageModel([{ ...gpt, enabled: false }, seedream], 'gpt')).toBeUndefined();
  });

  it('接入 Nano Banana 3，同时拒绝启用空版本或配置未开放的默认版本', () => {
    const disabledNano: ImageModelConfig = { model: 'nano', enabled: false, versions: [] };
    const nano: ImageModelConfig = {
      model: 'nano',
      enabled: true,
      versions: [...NANO_BANANA_MODEL_IDS],
      defaultVersion: NANO_BANANA_MODEL_IDS[0],
    };
    expect(siteContentSchema.safeParse({ ...catalog, imageModels: [seedream, disabledNano] }).success).toBe(true);
    expect(siteContentSchema.safeParse({ ...catalog, imageModels: [seedream, { ...disabledNano, enabled: true }] }).success).toBe(false);

    const content = siteContentSchema.parse({ ...catalog, imageModels: [seedream, nano] });
    expect(getConfiguredImageModel(content.imageModels, 'nano')).toEqual({
      model: 'nano',
      modelId: 'gemini-nano-banana-3',
    });
    expect(siteContentSchema.safeParse({
      ...catalog,
      imageModels: [seedream, { ...gpt, defaultVersion: 'gpt-image-2.6-flare' }],
    }).success).toBe(false);
  });
});

describe('按模型编译和收藏', () => {
  const style = STYLE_ITEMS.find((item) => item.id === 'swiss-grid')!;
  const raw: PromptInput = {
    style,
    mode: 'poster',
    subjectPresetId: 'trae',
    subject: getSubjectPreset('trae')!.prompt,
    typography: '4K 放映夜\n16:9，限时入场！',
    aspectRatio: '3:4',
  };

  it('切换编译格式和参数，同时保留主体与逐字文案', () => {
    const legacy = compilePrompt({ ...raw, seedreamVersion: '5.0' });
    const current = compilePrompt({ ...raw, model: 'gpt', modelId: 'gpt-image-2.6-sunburst' });

    expect(legacy.typoText).toBe(raw.typography);
    expect(legacy.warnings.map((warning) => warning.code)).toContain('v50-typo-length');
    expect(current.full).toContain('【创作目标】');
    expect(current.full).toContain(DEFAULT_TRAE_ACTION_AND_EXPRESSION);
    expect(current.full).toContain(raw.typography);
    expect(current.maxRecommendedChars).toBeNull();
    expect(current.warnings).toEqual([]);
    expect(current.recommendedSettings).toMatchObject({
      model: 'gpt-image-2.6-sunburst',
      size: '1152x1536',
      quality: 'high',
    });
  });

  it('GPT Image 配方往返保存具体版本和原始输入', () => {
    const input = { ...raw, model: 'gpt', modelId: 'gpt-image-2.6-flare' } as const;
    const result = compilePrompt(input);
    const recipe = recipeInputSchema.parse(createRecipeInput(input, result));
    const state = parseStoredState({ recipes: [{ ...recipe, id: 'test-recipe', savedAt: '12/13' }] });
    const saved = state.recipes[0]!;

    expect(getRecipeModelVersion(saved)).toBe(input.modelId);
    expect(saved.seedreamVersion).toBeUndefined();
    expect(saved.subjectPresetId).toBe('trae');
    expect(saved.typography).toBe(raw.typography);
    expect(saved.compiledPrompt).toBe(result.full);
  });

  it('按 Nano Banana 3 编译海报并往返保存模型版本', () => {
    const input = { ...raw, model: 'nano', modelId: NANO_BANANA_MODEL_IDS[0] } as const;
    const result = compilePrompt(input);
    const recipe = recipeInputSchema.parse(createRecipeInput(input, result));
    const state = parseStoredState({ recipes: [{ ...recipe, id: 'nano-recipe', savedAt: '12/13' }] });
    const saved = state.recipes[0]!;

    expect(result.full).toContain('【创作目标】');
    expect(result.full).toContain(raw.typography);
    expect(result.recommendedSettings).toMatchObject({
      model: 'gemini-nano-banana-3',
      apiVersion: 'v1beta',
      aspectRatio: '3:4',
      imageSize: '2K',
      thinkingLevel: 'high',
      background: 'auto',
      mimeType: 'image/png',
    });
    expect(result.recommendedSettings.referenceImagesTip).toContain('14 张');
    expect(getRecipeModelVersion(saved)).toBe(input.modelId);
    expect(saved.seedreamVersion).toBeUndefined();
    expect(saved.compiledPrompt).toBe(result.full);
  });

  it('Nano Banana 3 透明贴纸使用 v1beta 参数且不注入冲突背景词', () => {
    const result = compilePrompt({
      ...raw,
      model: 'nano',
      modelId: NANO_BANANA_MODEL_IDS[0],
      mode: 'sticker',
      scene: '不应出现的场景',
      typography: '',
      dieCutBorder: true,
    });

    expect(result.sceneText).toBe('');
    expect(result.full).toContain('白色模切边');
    expect(result.full).toContain('不添加背景场景');
    expect(result.full).not.toContain('不应出现的场景');
    expect(result.full).not.toContain('棋盘格');
    expect(result.recommendedSettings).toMatchObject({
      imageSize: '1K',
      thinkingLevel: 'medium',
      background: 'transparent',
      mimeType: 'image/png',
      apiVersion: 'v1beta',
    });
  });
});
