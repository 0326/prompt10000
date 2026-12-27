import { z } from 'zod';
import { GPT_IMAGE_MODEL_IDS, IMAGE_MODELS, NANO_BANANA_MODEL_IDS } from './image-models.js';

export const modelKeySchema = z.enum(['seedream', 'gpt', 'nano']);
export type ModelKeyValue = z.infer<typeof modelKeySchema>;

export const aspectRatioSchema = z.enum(['3:4', '1:1', '16:9', '4:3', '9:16', '2:3', '3:2', '21:9']);
export const deliverableModeSchema = z.enum(['poster', 'sticker', 'reference']);
export const seedreamVersionSchema = z.enum(['5.0', '5.5']);
export const gptImageModelIdSchema = z.enum(GPT_IMAGE_MODEL_IDS);
export const nanoBananaModelIdSchema = z.enum(NANO_BANANA_MODEL_IDS);
export const imageModelIdSchema = z.union([gptImageModelIdSchema, nanoBananaModelIdSchema]);
export const subjectPresetIdSchema = z.enum(['seed', 'trae', 'kitty', 'hajimi', 'other']);
export const styleOverridesSchema = z.object({
  lighting: z.string().max(240).optional(),
  colorPalette: z.string().max(240).optional(),
  composition: z.string().max(240).optional(),
});

const contentIdSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/);

export const categorySchema = z.object({
  id: contentIdSchema,
  label: z.string().trim().min(1).max(80),
  dotColor: z.string().max(80),
  hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});

export const styleItemSchema = z.object({
  id: contentIdSchema,
  sortOrder: z.number().int().nonnegative(),
  favoriteCount: z.number().int().nonnegative().default(0),
  category: contentIdSchema,
  subCategory: z.string().trim().min(1).max(100),
  title: z.string().trim().min(1).max(128),
  caseTitle: z.string().trim().min(1).max(200),
  ipImage: z.string().nullable(),
  caseImage: z.string().nullable(),
  modelImages: z.record(z.string(), z.record(z.string(), z.string())).optional(),
  assetStatus: z.enum(['draft', 'seedream-verified']),
  tags: z.array(z.string().trim().min(1).max(80)).max(30),
  supportsSticker: z.boolean(),
  supportsTypography: z.boolean(),
  defaultSubject: z.string().max(400),
  defaultTypo: z.string().max(200),
  defaultAspectRatio: aspectRatioSchema,
  kernel: z.object({
    genre: z.string().max(1000),
    styleAndMaterial: z.string().max(4000),
    actionAndExpression: z.string().max(1000).default(''),
    sceneAndProps: z.string().max(1000).default(''),
    compositionAndMargin: z.string().max(4000),
    lightingAndCamera: z.string().max(4000),
    colorPalette: z.string().max(500),
    exclusions: z.string().max(4000),
  }),
});

export const imageModelSettingsSchema = z.array(z.object({
  model: modelKeySchema,
  enabled: z.boolean(),
  versions: z.array(z.string()),
  defaultVersion: z.string().optional(),
})).superRefine((models, context) => {
  const seen = new Set<string>();
  for (const [index, entry] of models.entries()) {
    const family = IMAGE_MODELS[entry.model];
    if (seen.has(entry.model)) {
      context.addIssue({ code: 'custom', path: [index, 'model'], message: `${family.label} 重复配置。` });
    }
    seen.add(entry.model);
    if (new Set(entry.versions).size !== entry.versions.length ||
        entry.versions.some((id) => !family.versions.some((version) => version.id === id))) {
      context.addIssue({ code: 'custom', path: [index, 'versions'], message: `${family.label} 的版本重复或尚未接入。` });
    }
    if (entry.enabled && entry.versions.length === 0) {
      context.addIssue({ code: 'custom', path: [index, 'versions'], message: `请为 ${family.label} 选择可用版本。` });
    }
    if ((entry.enabled || entry.defaultVersion !== undefined) &&
        !entry.versions.some((version) => version === entry.defaultVersion)) {
      context.addIssue({ code: 'custom', path: [index, 'defaultVersion'], message: `${family.label} 的默认版本必须在所选版本中。` });
    }
  }
  if (!models.some((entry) => entry.enabled && entry.versions.length > 0)) {
    context.addIssue({ code: 'custom', message: '请至少启用一个已接入的模型。' });
  }
});

export const siteContentSchema = z.object({
  categories: z.array(categorySchema).min(1).max(100),
  styles: z.array(styleItemSchema).max(500),
  imageModels: imageModelSettingsSchema.optional(),
}).superRefine((content, context) => {
  const categoryIds = new Set<string>();
  for (const category of content.categories) {
    if (categoryIds.has(category.id)) {
      context.addIssue({ code: 'custom', message: `分类 ID 重复：${category.id}` });
    }
    categoryIds.add(category.id);
  }
  const styleIds = new Set<string>();
  for (const [index, style] of content.styles.entries()) {
    if (styleIds.has(style.id)) {
      context.addIssue({ code: 'custom', message: `画风 ID 重复：${style.id}` });
    }
    if (!categoryIds.has(style.category)) {
      context.addIssue({
        code: 'custom',
        path: ['styles', index, 'category'],
        message: `画风 ${style.id} 所属分类不存在`,
      });
    }
    styleIds.add(style.id);
  }
});

export type SiteContentValue = z.infer<typeof siteContentSchema>;

export const contentPatchSchema = z.object({
  categories: z.array(categorySchema).optional(),
  styles: z.array(styleItemSchema).optional(),
  removedStyleIds: z.array(contentIdSchema).max(500).optional(),
});

export type ContentPatchValue = z.infer<typeof contentPatchSchema>;

export const recipeInputSchema = z.object({
  styleId: z.string().min(1).max(64),
  styleTitle: z.string().min(1).max(128),
  model: modelKeySchema.default('seedream'),
  modelId: imageModelIdSchema.optional(),
  subjectPresetId: subjectPresetIdSchema.optional(),
  subject: z.string().max(400),
  action: z.string().max(240).optional(),
  scene: z.string().max(240).optional(),
  typography: z.string().max(200),
  aspectRatio: aspectRatioSchema,
  alphaEnabled: z.boolean().default(false),
  characterLocked: z.boolean().default(false),
  mode: deliverableModeSchema.optional(),
  seedreamVersion: seedreamVersionSchema.optional(),
  overrides: styleOverridesSchema.optional(),
  compiledPrompt: z.string().max(32000),
});

export const recipeSchema = recipeInputSchema.extend({
  id: z.string().min(1).max(80),
  savedAt: z.string().min(1).max(40),
});

export const stateSchema = z.object({
  recipes: z.array(recipeSchema).max(50),
});

export type RecipeInput = z.infer<typeof recipeInputSchema>;
export type SavedRecipe = z.infer<typeof recipeSchema>;
export type AppState = z.infer<typeof stateSchema>;

export function resolveDeliverableMode(
  recipe: Pick<RecipeInput, 'mode' | 'alphaEnabled' | 'characterLocked'>
): z.infer<typeof deliverableModeSchema> {
  return recipe.mode ?? (recipe.alphaEnabled ? 'sticker' : recipe.characterLocked ? 'reference' : 'poster');
}

export function getRecipeModelVersion(recipe: Pick<RecipeInput, 'model' | 'modelId' | 'seedreamVersion'>): string | undefined {
  return recipe.model === 'seedream' ? recipe.seedreamVersion ?? '5.0' : recipe.modelId;
}

export function normalizeState(state: AppState): AppState {
  return {
    recipes: state.recipes.map((recipe) => ({
      ...recipe,
      mode: resolveDeliverableMode(recipe),
      seedreamVersion: recipe.model === 'seedream' ? recipe.seedreamVersion ?? '5.0' : undefined,
    })),
  };
}

function normalizeLegacyAspectRatio(value: unknown): unknown {
  if (value === '3:4 小红书') return '3:4';
  if (value === '16:9 封面') return '16:9';
  return value;
}

export function parseStoredState(raw: unknown): AppState {
  if (raw && typeof raw === 'object' && Array.isArray((raw as { recipes?: unknown[] }).recipes)) {
    const record = raw as { recipes: unknown[] };
    const migrated = {
      ...record,
      recipes: record.recipes.map((recipe) =>
        recipe && typeof recipe === 'object'
          ? {
              ...(recipe as Record<string, unknown>),
              aspectRatio: normalizeLegacyAspectRatio((recipe as Record<string, unknown>).aspectRatio),
            }
          : recipe
      ),
    };
    return normalizeState(stateSchema.parse(migrated));
  }
  return normalizeState(stateSchema.parse(raw));
}

export const initial: AppState = { recipes: [] };

export const userSchema = z.object({
  uid: z.string(),
  nickname: z.string().optional(),
  avatar: z.string().optional(),
  isAdmin: z.boolean().default(false),
});
