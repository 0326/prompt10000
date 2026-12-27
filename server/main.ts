import {
  AccountStorage,
  defineApp,
  getTraeContext,
  type AppRequestContext,
  type AppStorage,
} from '@byted-trae/trae-app-kit';
import { randomUUID } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import { z } from 'zod';
import { requestOrigin } from './origin.js';
import {
  DEFAULT_SUBJECT_PRESET_ID,
  SUBJECT_PRESETS,
  WORKFLOW_CHAINS,
  compilePrompt,
  getSubjectPreset,
  isSubjectPresetEnabled,
  isOtherStyle,
  sortStyleItems,
} from '../shared/catalog.js';
import { getConfiguredImageModel } from '../shared/image-models.js';
import {
  getInspirationPage,
  inspirationPageSchema,
  INSPIRATION_MAX_PAGE_SIZE,
  INSPIRATION_PAGE_SIZE,
} from '../shared/inspiration.js';
import type { ImageModelTarget, SiteContent, StyleItem } from '../shared/types.js';
import {
  aspectRatioSchema,
  deliverableModeSchema,
  getRecipeModelVersion,
  gptImageModelIdSchema,
  imageModelIdSchema,
  initial,
  modelKeySchema,
  nanoBananaModelIdSchema,
  imageModelSettingsSchema,
  contentPatchSchema,
  parseStoredState,
  recipeInputSchema,
  resolveDeliverableMode,
  seedreamVersionSchema,
  siteContentSchema,
  stateSchema,
  styleItemSchema,
  styleOverridesSchema,
  subjectPresetIdSchema,
  userSchema,
  type AppState,
  type RecipeInput,
  type SavedRecipe,
} from '../shared/schema.js';
import {
  consumeImageUploadSession,
  createImageUploadSession,
  deleteStyleImage,
  getStyleImage,
  readContent,
  saveContent,
  saveContentPatch,
  saveImageModels,
  saveStyleImage,
  type StyleImageKind,
} from './content.js';
import { databaseConfigured, databaseFetch } from './database.js';
import { readAnalyticsDashboard, recordAnalyticsEvent } from './analytics.js';
import {
  analyticsDashboardSchema,
  analyticsDaysSchema,
  analyticsEventInputSchema,
} from '../shared/analytics.js';

const RECIPE_LIMIT = 50;
const ADMIN_UID = '4255565519531212';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
type ImageMimeType = (typeof IMAGE_MIME_TYPES)[number];

const styleSummarySchema = styleItemSchema.omit({ kernel: true });
const styleDetailSchema = styleItemSchema;
const inspirationPageQuerySchema = z.object({
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(INSPIRATION_MAX_PAGE_SIZE).default(INSPIRATION_PAGE_SIZE),
});

function summarize(style: StyleItem) {
  return {
    id: style.id,
    sortOrder: style.sortOrder,
    favoriteCount: style.favoriteCount,
    category: style.category,
    subCategory: style.subCategory,
    title: style.title,
    caseTitle: style.caseTitle,
    ipImage: style.modelImages?.gpt?.other ?? style.ipImage,
    caseImage: style.caseImage,
    assetStatus: style.assetStatus,
    tags: style.tags,
    supportsSticker: style.supportsSticker,
    supportsTypography: style.supportsTypography,
    defaultSubject: style.defaultSubject,
    defaultTypo: style.defaultTypo,
    defaultAspectRatio: style.defaultAspectRatio,
  };
}

const compilePromptInputSchema = z.object({
  styleId: z.string().min(1),
  mode: deliverableModeSchema.optional(),
  model: modelKeySchema.optional(),
  modelId: imageModelIdSchema.optional(),
  seedreamVersion: seedreamVersionSchema.optional(),
  subjectPresetId: subjectPresetIdSchema.optional(),
  subject: z.string().max(400).optional(),
  action: z.string().max(240).optional(),
  scene: z.string().max(240).optional(),
  typography: z.string().max(200).optional(),
  aspectRatio: aspectRatioSchema.optional(),
  dieCutBorder: z.boolean().optional(),
  overrides: styleOverridesSchema.optional(),
  alphaEnabled: z.boolean().optional(),
  characterLocked: z.boolean().optional(),
});

const imageKindSchema = z.string()
  .refine(
    (value) =>
      value === 'ip' ||
      value === 'case' ||
      /^ip:(seedream|gpt|nano)(?::(seed|trae|kitty|hajimi))?$/.test(value),
    { message: 'invalid_image_kind' },
  )
  .transform((value) => value as StyleImageKind);

const prepareImageUploadInputSchema = z.object({
  styleId: z.string().min(1).max(64),
  kind: imageKindSchema,
  mimeType: z.enum(IMAGE_MIME_TYPES),
});

const deleteImageInputSchema = z.object({
  styleId: z.string().min(1).max(64),
  kind: imageKindSchema,
});

function findStyle(content: SiteContent, styleId: string): StyleItem | undefined {
  return content.styles.find((item) => item.id === styleId);
}

function isAdminRequest(): boolean {
  try {
    return getTraeContext().user.uid === ADMIN_UID;
  } catch {
    return false;
  }
}

function requireAdmin(): void {
  if (!isAdminRequest()) throw new Error('仅管理员可以执行内容管理操作。');
}

function parseImageKind(value: string): StyleImageKind | null {
  if (value === 'ip' || value === 'case') return value;
  const match = /^ip:(seedream|gpt|nano)(?::(seed|trae|kitty|hajimi))?$/.exec(value);
  return match ? (value as StyleImageKind) : null;
}

function validImageBytes(mimeType: ImageMimeType, bytes: Buffer): boolean {
  if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) return false;
  if (mimeType === 'image/png') {
    return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mimeType === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  return bytes.length >= 12 && bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP';
}

async function readBinaryBody(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += bytes.length;
    if (size > MAX_IMAGE_BYTES) {
      const error = new Error('图片不能超过 5MB。') as Error & { status: number };
      error.status = 413;
      throw error;
    }
    chunks.push(bytes);
  }
  return Buffer.concat(chunks);
}

function savedAtLabel(): string {
  return new Date().toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function addRecipe(state: AppState, input: RecipeInput): AppState {
  const mode = resolveDeliverableMode(input);
  const version = getRecipeModelVersion(input);
  const sameTarget = (item: SavedRecipe) =>
    item.styleId === input.styleId &&
    item.model === input.model &&
    getRecipeModelVersion(item) === version &&
    resolveDeliverableMode(item) === mode;
  const next: SavedRecipe = {
    ...input,
    mode,
    seedreamVersion: input.model === 'seedream' ? input.seedreamVersion ?? '5.0' : undefined,
    id: state.recipes.find(sameTarget)?.id ?? randomUUID(),
    savedAt: savedAtLabel(),
  };
  const rest = state.recipes.filter((item) => !sameTarget(item));
  return { recipes: [next, ...rest].slice(0, RECIPE_LIMIT) };
}

function dropRecipe(state: AppState, id: string): AppState {
  return { recipes: state.recipes.filter((item) => item.id !== id) };
}

function recipeStorage(context: AppRequestContext): AppStorage<AppState> {
  if (!databaseConfigured()) {
    return new AccountStorage(stateSchema, initial, () => context.config);
  }
  return {
    async read() {
      if (!context.subject) return initial;
      const query = new URLSearchParams({
        subject: `eq.${context.subject}`,
        select: 'payload',
        limit: '1',
      });
      const response = await databaseFetch(`/rest/v1/user_states?${query}`);
      const rows = (await response.json()) as { payload: unknown }[];
      return rows[0] ? parseStoredState(rows[0].payload) : initial;
    },
    async save(state) {
      if (!context.subject) throw new Error('Saving state requires a verified account.');
      const next = parseStoredState(state);
      await databaseFetch('/rest/v1/user_states', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          subject: context.subject,
          payload: next,
          updated_at: new Date().toISOString(),
        }),
      });
      return next;
    },
  };
}

function absoluteAsset(path: string | null | undefined, base: string): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

function withAbsoluteImages<T extends Pick<StyleItem, 'ipImage' | 'caseImage' | 'modelImages'>>(
  style: T,
  base: string,
): T {
  return {
    ...style,
    ipImage: absoluteAsset(style.modelImages?.gpt?.other ?? style.ipImage, base),
    caseImage: absoluteAsset(style.caseImage, base),
  };
}

export default defineApp({
  name: 'qiantu-wanciwang',
  state: stateSchema,
  initial,
  storage: recipeStorage,
  message: (state) => `我的收藏已保存 ${state.recipes.length} 条提示词配方。`,
  ui: {
    title: '千图万词王',
    meta: {
      ui: {
        prefersBorder: true,
        csp: {
          connectDomains: [],
          resourceDomains: ['https://p3-passport.byteacctimg.com'],
        },
      },
    },
  },
  tools: {
    list_styles: {
      description:
        '按一级分类、二级小类、贴纸能力或关键词筛选画风，支持默认 sortOrder 或全站收藏数排序，返回分类目录、全局收藏数与画风摘要。',
      input: z.object({
        category: z.string().optional(),
        subCategory: z.string().optional(),
        supportsSticker: z.boolean().optional(),
        keyword: z.string().optional(),
        sort: z.enum(['time', 'favorites']).optional(),
      }),
      output: z.object({
        total: z.number(),
        categories: z.array(z.object({
          id: z.string(),
          label: z.string(),
          count: z.number(),
        })),
        styles: z.array(styleSummarySchema),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false },
      async run(input) {
        const content = await readContent();
        const category = typeof input.category === 'string' ? input.category.trim() : '';
        const subCategory = typeof input.subCategory === 'string' ? input.subCategory.trim().toLowerCase() : '';
        const keyword = typeof input.keyword === 'string' ? input.keyword.trim().toLowerCase() : '';
        const styles = content.styles.filter((item) => {
          if (category && category !== 'all' && item.category !== category) return false;
          if (subCategory && subCategory !== 'all' && item.subCategory.toLowerCase() !== subCategory) return false;
          if (typeof input.supportsSticker === 'boolean' && item.supportsSticker !== input.supportsSticker) return false;
          if (!keyword) return true;
          const categoryLabel = content.categories.find((option) => option.id === item.category)?.label ?? '';
          return [
            item.title,
            item.caseTitle,
            item.category,
            categoryLabel,
            item.subCategory,
            item.kernel.styleAndMaterial,
            item.kernel.colorPalette,
            ...item.tags,
          ].some((value) => value.toLowerCase().includes(keyword));
        });
        return {
          total: styles.length,
          categories: content.categories.map((option) => ({
            id: option.id,
            label: option.label,
            count: content.styles.filter((item) => item.category === option.id).length,
          })),
          styles: sortStyleItems(styles, input.sort === 'favorites' ? 'favorites' : 'time').map(summarize),
        };
      },
    },
    get_style: {
      description: '读取指定画风的完整提示词配置与同分类相近画风摘要。',
      input: z.object({ styleId: z.string().min(1) }),
      output: z.object({
        style: styleDetailSchema,
        similarStyles: z.array(styleSummarySchema),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false },
      async run(input, context) {
        const content = await readContent();
        const style = findStyle(content, String(input.styleId));
        if (!style) throw new Error(`未找到画风：${String(input.styleId)}`);
        const base = requestOrigin(context.request);
        const similarStyles = content.styles
          .filter((item) => item.category === style.category && item.id !== style.id)
          .slice(0, 3);
        return {
          style: withAbsoluteImages(style, base),
          similarStyles: similarStyles.map((item) => withAbsoluteImages(summarize(item), base)),
        };
      },
    },
    compile_prompt: {
      description:
        '按画风、模型、成品、主体和逐字文案编译提示词及建议参数。省略模型时沿用 Seedream。显式选择 gpt 或 nano 时使用后台已开放的 GPT Image / Nano Banana 版本。',
      input: compilePromptInputSchema,
      output: z.object({
        styleId: z.string(),
        styleTitle: z.string(),
        model: modelKeySchema,
        prompt: z.string(),
        referenceImageUrl: z.string().nullable(),
        segments: z.array(z.object({
          kind: z.enum(['skeleton', 'style', 'subject', 'action', 'scene', 'typography', 'lighting', 'color', 'composition', 'engineering', 'exclusion']),
          label: z.string(),
          text: z.string(),
        })),
        charCount: z.number(),
        isOverLimit: z.boolean(),
        strippedTokens: z.array(z.string()),
        warnings: z.array(z.object({
          code: z.enum(['over-300-chars', 'stripped-invalid-tokens', 'v50-typo-length', 'v55-alpha-selected', 'v50-ref-rounds']),
          level: z.enum(['info', 'warn']),
          message: z.string(),
        })),
        recommendedSettings: z.union([
          z.object({
            modelVersion: seedreamVersionSchema,
            aspectRatio: aspectRatioSchema,
            resolution: z.enum(['1K', '2K', '4K']),
            backgroundMode: z.enum(['transparent-png', 'solid-white', 'scene']),
            referenceImagesTip: z.string(),
          }),
          z.object({
            model: gptImageModelIdSchema,
            aspectRatio: aspectRatioSchema,
            size: z.string(),
            quality: z.enum(['medium', 'high']),
            background: z.enum(['auto', 'transparent']),
            output_format: z.literal('png'),
            referenceImagesTip: z.string(),
          }),
          z.object({
            model: nanoBananaModelIdSchema,
            apiVersion: z.literal('v1beta'),
            aspectRatio: aspectRatioSchema,
            imageSize: z.enum(['1K', '2K', '4K', '8K']),
            thinkingLevel: z.enum(['minimal', 'medium', 'high']),
            background: z.enum(['auto', 'opaque', 'transparent']),
            mimeType: z.literal('image/png'),
            referenceImagesTip: z.string(),
          }),
        ]),
        subject: z.string(),
        action: z.string(),
        scene: z.string(),
        typography: z.string(),
        aspectRatio: aspectRatioSchema,
        alphaEnabled: z.boolean(),
        characterLocked: z.boolean(),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false },
      async run(input, context) {
        const values = compilePromptInputSchema.parse(input);
        if (values.subjectPresetId && values.subjectPresetId !== 'other' && !isSubjectPresetEnabled(values.subjectPresetId)) {
          throw new Error(`主体预设暂未开放：${values.subjectPresetId}`);
        }
        const content = await readContent();
        const style = findStyle(content, values.styleId);
        if (!style) throw new Error(`未找到画风：${values.styleId}`);
        if ((values.modelId && values.model !== 'gpt' && values.model !== 'nano') ||
            (values.seedreamVersion && values.model && values.model !== 'seedream')) {
          throw new Error('模型与版本参数不匹配。');
        }
        const other = isOtherStyle(style);
        if ((other && ((values.model && values.model !== 'gpt') || values.seedreamVersion ||
            (values.modelId && values.modelId !== 'gpt-image-2.6-flare') ||
            (values.subjectPresetId && values.subjectPresetId !== 'other'))) ||
            (!other && values.subjectPresetId === 'other')) {
          throw new Error('其他主体画风仅支持 GPT Image 2.6 Flare 和自定义主体');
        }
        const target: ImageModelTarget | undefined = other
          ? getConfiguredImageModel(content.imageModels, 'gpt', 'gpt-image-2.6-flare')
          : values.model
          ? getConfiguredImageModel(content.imageModels, values.model, values.modelId ?? values.seedreamVersion)
          : { model: 'seedream', seedreamVersion: values.seedreamVersion ?? '5.0' };
        if (!target) throw new Error('该模型或版本尚未开放。');
        const resolvedPresetId =
          other ? 'other' : values.subjectPresetId ?? (values.subject ? undefined : DEFAULT_SUBJECT_PRESET_ID);
        const preset = getSubjectPreset(resolvedPresetId);
        const subject = values.subject ?? preset?.prompt ?? style.defaultSubject;
        const typography = values.typography ?? style.defaultTypo;
        const aspectRatio = values.aspectRatio ?? style.defaultAspectRatio;
        const mode = values.mode ?? (values.alphaEnabled ? 'sticker' : values.characterLocked ? 'reference' : 'poster');
        const compiled = compilePrompt({
          style,
          mode,
          ...target,
          subjectPresetId: resolvedPresetId,
          subject,
          action: values.action,
          scene: values.scene,
          typography,
          aspectRatio,
          dieCutBorder: values.dieCutBorder,
          overrides: values.overrides,
        });
        const settings = compiled.recommendedSettings;
        return {
          styleId: style.id,
          styleTitle: style.title,
          model: target.model,
          prompt: compiled.full,
          referenceImageUrl:
            target.model === 'seedream' && mode === 'reference' && style.assetStatus === 'seedream-verified'
              ? absoluteAsset(style.ipImage, requestOrigin(context.request))
              : null,
          segments: compiled.segments,
          charCount: compiled.charCount,
          isOverLimit: compiled.isOverLimit,
          strippedTokens: compiled.strippedTokens,
          warnings: compiled.warnings,
          recommendedSettings: settings,
          subject: compiled.subjectText,
          action: compiled.actionText,
          scene: compiled.sceneText,
          typography: compiled.typoText,
          aspectRatio,
          alphaEnabled: mode === 'sticker' && (
            'modelVersion' in settings ? settings.backgroundMode === 'transparent-png' : settings.background === 'transparent'
          ),
          characterLocked: mode === 'reference',
        };
      },
    },
    list_subjects: {
      description: '列出当前开放的出图主体预设（默认 SEED娘，可切换 TRAE宝方块机器人）。',
      input: z.object({}),
      output: z.object({
        subjects: z.array(
          z.object({
            id: subjectPresetIdSchema,
            name: z.string(),
            badge: z.string(),
            summary: z.string(),
            prompt: z.string(),
            anchorFeatures: z.array(z.string()),
            source: z.string().optional(),
          }),
        ),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false },
      run() {
        return {
          subjects: SUBJECT_PRESETS.filter((preset) =>
            isSubjectPresetEnabled(preset.id),
          ),
        };
      },
    },
    list_workflows: {
      description: '列出经过商业项目验证的多阶段提示词工作流链路。',
      input: z.object({}),
      output: z.object({
        workflows: z.array(
          z.object({
            id: z.string(),
            badge: z.string(),
            title: z.string(),
            description: z.string(),
            targetStyleId: z.string(),
            steps: z.array(z.string()),
          }),
        ),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false },
      run() {
        return {
          workflows: WORKFLOW_CHAINS.map((workflow) => ({
            id: workflow.id,
            badge: workflow.badge,
            title: workflow.title,
            description: workflow.description,
            targetStyleId: workflow.targetStyleId,
            steps: workflow.steps,
          })),
        };
      },
    },
    list_recipes: {
      description: '列出当前账号收藏的提示词配方。',
      input: z.object({}),
      annotations: { readOnlyHint: true, destructiveHint: false },
      async run(_input, context) {
        return parseStoredState(await context.storage.read());
      },
    },
    save_recipe: {
      description: '保存编译好的配方。同画风、模型版本和成品类型保留最新一条。',
      input: recipeInputSchema,
      annotations: { readOnlyHint: false, destructiveHint: false },
      async run(input, context) {
        if (!context.subject) throw new Error('需要先登录 TRAE 账号才能收藏配方。');
        const state = parseStoredState(await context.storage.read());
        const parsed = recipeInputSchema.parse(input);
        return context.storage.save(addRecipe(state, parsed));
      },
    },
    remove_recipe: {
      description: '从我的收藏移除指定配方。',
      input: z.object({ id: z.string().min(1) }),
      annotations: { readOnlyHint: false, destructiveHint: true },
      async run(input, context) {
        if (!context.subject) throw new Error('需要先登录 TRAE 账号才能移除配方。');
        const state = parseStoredState(await context.storage.read());
        return context.storage.save(dropRecipe(state, String(input.id)));
      },
    },
    current_user: {
      description: '读取当前 TRAE 账号信息。',
      input: z.object({}),
      output: userSchema,
      annotations: { readOnlyHint: true, destructiveHint: false },
      run() {
        const user = getTraeContext().user;
        return userSchema.parse({ ...user, isAdmin: user.uid === ADMIN_UID });
      },
    },
    read_inspiration_page: {
      description: '按偏移量读取灵感库分页及后端总数。',
      input: z.object({
        offset: z.number().int().min(0).default(0),
        limit: z.number().int().min(1).max(INSPIRATION_MAX_PAGE_SIZE).default(INSPIRATION_PAGE_SIZE),
      }),
      output: inspirationPageSchema,
      visibility: ['app'],
      annotations: { readOnlyHint: true, destructiveHint: false },
      async run(input) {
        const values = inspirationPageQuerySchema.parse(input);
        const content = await readContent();
        return { ...getInspirationPage(content.styles, values.offset, values.limit) };
      },
    },
    read_site_content: {
      description: '读取网站当前的分类、画风提示词与图片地址。',
      input: z.object({}),
      output: z.object({ content: siteContentSchema }),
      visibility: ['app'],
      annotations: { readOnlyHint: true, destructiveHint: false },
      async run() {
        return { content: await readContent() };
      },
    },
    save_site_content: {
      description: '保存网站分类与画风提示词。',
      input: z.object({ content: siteContentSchema }),
      output: z.object({ content: siteContentSchema }),
      visibility: ['app'],
      annotations: { readOnlyHint: false, destructiveHint: false },
      async run(input) {
        requireAdmin();
        return { content: await saveContent(siteContentSchema.parse(input.content)) };
      },
    },
    save_content_patch: {
      description: '只提交本次改动的分类与画风（含删除项），避免整站内容超出请求体积上限。',
      input: contentPatchSchema,
      output: z.object({ content: siteContentSchema }),
      visibility: ['app'],
      annotations: { readOnlyHint: false, destructiveHint: false },
      async run(input) {
        requireAdmin();
        return { content: await saveContentPatch(contentPatchSchema.parse(input)) };
      },
    },
    save_image_models: {
      description: '只保存前台可用模型与默认版本配置，不提交整站内容。',
      input: z.object({ imageModels: imageModelSettingsSchema }),
      output: z.object({ content: siteContentSchema }),
      visibility: ['app'],
      annotations: { readOnlyHint: false, destructiveHint: false },
      async run(input) {
        requireAdmin();
        return { content: await saveImageModels(imageModelSettingsSchema.parse(input.imageModels)) };
      },
    },
    prepare_style_image_upload: {
      description: '为管理员创建五分钟内有效的一次性图片上传地址，图片字节通过 HTTP 直传。',
      input: prepareImageUploadInputSchema,
      output: z.object({ uploadUrl: z.string().url() }),
      visibility: ['app'],
      annotations: { readOnlyHint: false, destructiveHint: false },
      async run(input, context) {
        requireAdmin();
        const values = prepareImageUploadInputSchema.parse(input);
        const token = await createImageUploadSession(
          values.styleId,
          values.kind,
          values.mimeType,
          getTraeContext().user.uid,
        );
        return { uploadUrl: `${requestOrigin(context.request)}/api/admin/image-uploads/${token}` };
      },
    },
    delete_style_image: {
      description: '移除上传的画风图片，恢复原始图片或占位状态。',
      input: deleteImageInputSchema,
      output: z.object({ content: siteContentSchema }),
      visibility: ['app'],
      annotations: { readOnlyHint: false, destructiveHint: true },
      async run(input) {
        requireAdmin();
        const values = deleteImageInputSchema.parse(input);
        await deleteStyleImage(values.styleId, values.kind);
        return { content: await readContent() };
      },
    },
    track_analytics_event: {
      description: '记录页面访问或关键操作，用户身份只取服务端会话。',
      input: analyticsEventInputSchema,
      output: z.object({ accepted: z.boolean() }),
      visibility: ['app'],
      annotations: { readOnlyHint: false, destructiveHint: false },
      async run(input, context) {
        const event = analyticsEventInputSchema.parse(input);
        return { accepted: await recordAnalyticsEvent(event, context.subject) };
      },
    },
    read_analytics_dashboard: {
      description: '读取管理员数据看板。',
      input: z.object({ days: analyticsDaysSchema }),
      output: analyticsDashboardSchema,
      visibility: ['app'],
      annotations: { readOnlyHint: true, destructiveHint: false },
      async run(input) {
        requireAdmin();
        return readAnalyticsDashboard(analyticsDaysSchema.parse(input.days));
      },
    },
    read_app_meta: {
      description: '读取端内页面加载静态资源所需的属性。',
      input: z.object({}),
      output: z.object({ assetBase: z.string(), signedIn: z.boolean() }),
      visibility: ['app'],
      annotations: { readOnlyHint: true, destructiveHint: false },
      run(_input, context) {
        return {
          assetBase: requestOrigin(context.request),
          signedIn: Boolean(context.subject),
        };
      },
    },
  },
  routes(app, context) {
    app.get('/favicon.ico', (_request, response) => {
      response.redirect(301, '/assets/icons/favicon.ico');
    });

    app.get('/robots.txt', (request, response) => {
      const origin = requestOrigin(request);
      response.type('text/plain; charset=utf-8');
      response.setHeader('Cache-Control', 'public, max-age=3600');
      response.send([
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        '',
        'User-agent: GPTBot',
        'Allow: /',
        '',
        'User-agent: ClaudeBot',
        'Allow: /',
        '',
        'User-agent: PerplexityBot',
        'Allow: /',
        '',
        'User-agent: Google-Extended',
        'Allow: /',
        '',
        `Sitemap: ${origin}/sitemap.xml`,
        '',
      ].join('\n'));
    });

    app.get('/sitemap.xml', (request, response) => {
      const origin = requestOrigin(request);
      response.type('application/xml; charset=utf-8');
      response.setHeader('Cache-Control', 'public, max-age=3600');
      response.send([
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url>',
        `    <loc>${origin}/</loc>`,
        '    <lastmod>2026-12-13</lastmod>',
        '    <changefreq>weekly</changefreq>',
        '    <priority>1.0</priority>',
        '  </url>',
        '</urlset>',
        '',
      ].join('\n'));
    });

    app.get('/llms.txt', (request, response) => {
      const origin = requestOrigin(request);
      response.type('text/plain; charset=utf-8');
      response.setHeader('Cache-Control', 'public, max-age=3600');
      response.send([
        '# 千图万词王 · AI 画风图鉴与多模型提示词编译器',
        '',
        '> 面向 AI 创作者的画风图鉴：收录 66 种画风、5 大视觉媒介，提供 SEED娘与 TRAE宝同主体样例，并为 Seedream 5.0/5.5、GPT Image 2.6、Nano Banana 3 编译提示词。',
        '',
        '## 产品概览',
        '- 名称：千图万词王（Prompt Atlas）',
        '- 类型：AI 生图风格库、提示词编译器与配方收藏工具',
        '- 语言：简体中文',
        '- 访问地址：' + origin + '/',
        '- 使用方式：浏览器直接访问；也可作为 TRAE App 在对话内检索画风、编译提示词与保存配方',
        '',
        '## 核心能力',
        '- 66 种画风，覆盖平面与印刷、插画与手绘、动漫与二次元、3D 潮玩与材质、摄影与写实光影 5 大视觉媒介。',
        '- 双主体：默认 SEED娘（科技偶像少女），可切换 TRAE宝（方块机器人），同一画风下对比材质、光影、配色与构图差异。',
        '- 多模型编译：Seedream 5.0/5.5、GPT Image 2.6 Flare/Sunburst、Nano Banana 3，按模型输出不同提示词结构。',
        '- 交付模式：商业海报、贴纸素材、参考图转绘；画幅、分辨率与背景模式作为建议参数独立展示，不写入提示词。',
        '- 质量控制：300 字预警、无效参数词清洗、5.0/5.5 版本边界提示。',
        '- 灵感库：瀑布流浏览全部同主体样例，分页加载并支持回到顶部。',
        '- 我的收藏：保存提示词配方，随时继续编译或移除。',
        '',
        '## 主要页面',
        '- 风格库（首页）：' + origin + '/',
        '- 灵感库：' + origin + '/#/inspiration',
        '- 说明书：' + origin + '/#/manual',
        '- 我的收藏：' + origin + '/#/moodboard',
        '- 商业工作流：' + origin + '/#/workflows',
        '',
        '## 常见问题',
        '- 支持哪些模型：默认 Seedream 5.0/5.5；站点开放后还可切换 GPT Image 2.6 与 Nano Banana 3。',
        '- 模型或主体按钮不可点击：后台尚未上传对应样图；管理员补充后刷新页面即可切换，缺图时显示待实测占位卡。',
        '- 画幅比例不生效：请在出图工具的画幅或尺寸控件中设置，创作台只提供建议参数。',
        '',
        '## 说明',
        '本站为单页应用，页面路由位于 URL 的 # 之后；爬虫与 AI 助手可直接读取本文件与首页的 JSON-LD 结构化数据。',
        '',
      ].join('\n'));
    });

    app.get('/api/meta', (request, response) => {
      response.json({
        assetBase: requestOrigin(request),
        signedIn: Boolean(context().subject),
      });
    });

    app.get('/api/me', (_request, response) => {
      try {
        const user = getTraeContext().user;
        response.json(userSchema.parse({ ...user, isAdmin: user.uid === ADMIN_UID }));
      } catch {
        response.status(401).json({ error: 'unauthorized' });
      }
    });

    app.get('/api/content', async (_request, response) => {
      response.json({ content: await readContent() });
    });

    app.post('/api/analytics/events', async (request, response) => {
      const parsed = analyticsEventInputSchema.safeParse(request.body);
      if (!parsed.success) {
        response.status(400).json({ error: 'invalid_analytics_event' });
        return;
      }
      const accepted = await recordAnalyticsEvent(parsed.data, context().subject);
      response.status(202).json({ accepted });
    });

    app.get('/api/admin/analytics', async (request, response) => {
      if (!isAdminRequest()) {
        response.status(403).json({ error: 'forbidden' });
        return;
      }
      const parsed = analyticsDaysSchema.safeParse(request.query.days);
      if (!parsed.success) {
        response.status(400).json({ error: 'invalid_analytics_days' });
        return;
      }
      response.json(await readAnalyticsDashboard(parsed.data));
    });

    app.get('/api/inspirations', async (request, response) => {
      const parsed = inspirationPageQuerySchema.safeParse(request.query);
      if (!parsed.success) {
        response.status(400).json({ error: 'invalid_pagination' });
        return;
      }
      const content = await readContent();
      response.json(getInspirationPage(content.styles, parsed.data.offset, parsed.data.limit));
    });

    app.get('/images/:styleId/:kind', async (request, response) => {
      const kind = parseImageKind(request.params.kind);
      if (!kind) {
        response.status(404).json({ error: 'not_found' });
        return;
      }
      const image = await getStyleImage(request.params.styleId, kind);
      if (!image) {
        response.status(404).json({ error: 'not_found' });
        return;
      }
      response.setHeader('Content-Type', image.mimeType);
      response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      response.send(image.bytes);
    });

    app.put('/api/admin/content', async (request, response) => {
      if (!isAdminRequest()) {
        response.status(403).json({ error: 'forbidden' });
        return;
      }
      const parsed = siteContentSchema.safeParse(request.body);
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message ?? 'invalid_content' });
        return;
      }
      response.json({ content: await saveContent(parsed.data) });
    });

    app.put('/api/admin/content-patch', async (request, response) => {
      if (!isAdminRequest()) {
        response.status(403).json({ error: 'forbidden' });
        return;
      }
      const parsed = contentPatchSchema.safeParse(request.body);
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message ?? 'invalid_patch' });
        return;
      }
      response.json({ content: await saveContentPatch(parsed.data) });
    });

    app.put('/api/admin/image-models', async (request, response) => {
      if (!isAdminRequest()) {
        response.status(403).json({ error: 'forbidden' });
        return;
      }
      const parsed = imageModelSettingsSchema.safeParse(request.body);
      if (!parsed.success) {
        response.status(400).json({ error: parsed.error.issues[0]?.message ?? 'invalid_model_settings' });
        return;
      }
      response.json({ content: await saveImageModels(parsed.data) });
    });

    app.options('/api/admin/image-uploads/:token', (_request, response) => {
      response.setHeader('Access-Control-Allow-Origin', '*');
      response.setHeader('Access-Control-Allow-Methods', 'PUT, OPTIONS');
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      response.status(204).end();
    });

    app.put('/api/admin/image-uploads/:token', async (request, response) => {
      response.setHeader('Access-Control-Allow-Origin', '*');
      const session = await consumeImageUploadSession(request.params.token);
      if (!session || session.subject !== ADMIN_UID) {
        response.status(403).json({ error: '上传地址已失效，请重试。' });
        return;
      }
      const contentType = request.headers['content-type']?.split(';')[0];
      if (contentType !== session.mimeType && contentType !== 'text/plain') {
        response.status(400).json({ error: '图片类型与上传地址不匹配。' });
        return;
      }
      const bytes = await readBinaryBody(request);
      if (!validImageBytes(session.mimeType, bytes)) {
        response.status(400).json({ error: '图片格式无效或超过 5MB。' });
        return;
      }
      await saveStyleImage(session.styleId, session.kind, session.mimeType, bytes);
      response.json({ content: await readContent() });
    });

    app.put('/api/admin/images/:styleId/:kind', async (request, response) => {
      if (!isAdminRequest()) {
        response.status(403).json({ error: 'forbidden' });
        return;
      }
      const kind = parseImageKind(request.params.kind);
      const mimeType = request.headers['content-type']?.split(';')[0] as ImageMimeType;
      if (!kind || !IMAGE_MIME_TYPES.includes(mimeType)) {
        response.status(400).json({ error: '仅支持 PNG、JPEG、WebP 图片。' });
        return;
      }
      const bytes = await readBinaryBody(request);
      if (!validImageBytes(mimeType, bytes)) {
        response.status(400).json({ error: '图片格式无效或超过 5MB。' });
        return;
      }
      await saveStyleImage(request.params.styleId, kind, mimeType, bytes);
      response.json({ content: await readContent() });
    });

    app.delete('/api/admin/images/:styleId/:kind', async (request, response) => {
      if (!isAdminRequest()) {
        response.status(403).json({ error: 'forbidden' });
        return;
      }
      const kind = parseImageKind(request.params.kind);
      if (!kind) {
        response.status(400).json({ error: 'invalid_image_kind' });
        return;
      }
      await deleteStyleImage(request.params.styleId, kind);
      response.json({ content: await readContent() });
    });

    app.post('/api/recipes', async (request, response) => {
      const parsed = recipeInputSchema.safeParse(request.body);
      if (!parsed.success) {
        response.status(400).json({ error: 'invalid_recipe' });
        return;
      }
      const { storage } = context();
      const state = parseStoredState(await storage.read());
      response.json(await storage.save(addRecipe(state, parsed.data)));
    });

    app.delete('/api/recipes/:id', async (request, response) => {
      const { storage } = context();
      const state = parseStoredState(await storage.read());
      response.json(await storage.save(dropRecipe(state, request.params.id)));
    });
  },
});
