import { mountApp } from '@byted-trae/trae-app-kit/web';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import {
  initial,
  normalizeState,
  siteContentSchema,
  stateSchema,
  userSchema,
  type AppState,
  type ContentPatchValue,
  type RecipeInput,
} from '../shared/schema.js';
import { App } from './app.js';
import { applyFontFaces } from './fonts.js';
import {
  buildGenerationMessage,
  type GenerationRequest,
  type CopyGenerationResult,
} from './generation.js';
import { copyText } from './clipboard.js';
import { ErrorScreen, LoadingScreen, LoginScreen } from './screens.js';
import type { HeaderUser } from './components/Header.js';
import { DEFAULT_SITE_CONTENT, type StyleImageKind } from './content.js';
import { inspirationPageSchema, type InspirationPage as InspirationPageData } from '../shared/inspiration.js';
import type { SiteContent } from '../shared/types.js';
import {
  analyticsDashboardSchema,
  type AnalyticsDashboard,
  type AnalyticsEventInput,
} from '../shared/analytics.js';
import { configureAnalytics, trackAnalytics } from './analytics.js';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');

const root = createRoot(container);

let data: AppState = initial;
let assetBase = '';
let user: HeaderUser | null = null;
let content: SiteContent = DEFAULT_SITE_CONTENT;
let booted = false;
let failure: 'login' | 'error' | null = null;

const client = mountApp({
  name: 'qiantu-wanciwang',
  state: stateSchema,
  render(next) {
    data = normalizeState(next);
    if (booted) paint();
  },
});

function paint(): void {
  if (failure === 'login') {
    root.render(createElement(LoginScreen));
    return;
  }
  if (failure === 'error') {
    root.render(
      createElement(ErrorScreen, {
        onRetry: () => {
          window.location.hash = '';
          window.location.reload();
        },
      }),
    );
    return;
  }
  if (!booted || !assetBase) {
    root.render(createElement(LoadingScreen));
    return;
  }
  root.render(
    createElement(App, {
      data,
      assetBase,
      user,
      content,
      onReadInspirationPage: readInspirationPage,
      canSendToTrae: client.mode === 'host',
      onSaveContent: saveSiteContent,
      onSaveContentPatch: saveContentPatch,
      onSaveImageModels: saveImageModels,
      onUploadImage: uploadStyleImage,
      onDeleteImage: deleteStyleImage,
      onSave: saveRecipe,
      onRemove: removeRecipe,
      onCopyToTrae: copyToTrae,
      onReadAnalyticsDashboard: readAnalyticsDashboard,
    }),
  );
}

async function readAssetBase(): Promise<string> {
  const meta = (await client.read({
    path: '/api/meta',
    tool: 'read_app_meta',
  })) as { assetBase?: string };
  return typeof meta?.assetBase === 'string' ? meta.assetBase : '';
}

async function readUser(): Promise<HeaderUser | null> {
  try {
    if (client.mode === 'web') {
      const response = await fetch('/api/me');
      if (!response.ok) return null;
      return userSchema.parse(await response.json());
    }
    const result = await client.callTool({ name: 'current_user', arguments: {} });
    if (result.isError) return null;
    return userSchema.parse(result.structuredContent);
  } catch {
    return null;
  }
}

async function readSiteContent(): Promise<SiteContent> {
  const result = await client.read({ path: '/api/content', tool: 'read_site_content' });
  return siteContentSchema.parse((result as { content?: unknown }).content);
}

async function sendAnalyticsEvent(event: AnalyticsEventInput): Promise<void> {
  if (client.mode === 'web') {
    const response = await fetch('/api/analytics/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
      keepalive: true,
    });
    if (!response.ok) throw new Error('Analytics event rejected');
    return;
  }
  const result = await client.callTool({ name: 'track_analytics_event', arguments: event });
  if (result.isError) throw new Error('Analytics event rejected');
}

async function readAnalyticsDashboard(days: number): Promise<AnalyticsDashboard> {
  if (client.mode === 'web') {
    const response = await fetch(`/api/admin/analytics?days=${days}`, { cache: 'no-store' });
    if (!response.ok) throw await requestError(response, '统计数据读取失败');
    return analyticsDashboardSchema.parse(await response.json());
  }
  const result = await client.callTool({ name: 'read_analytics_dashboard', arguments: { days } });
  if (result.isError) throw new Error('统计数据读取失败');
  return analyticsDashboardSchema.parse(result.structuredContent);
}

async function readInspirationPage(offset: number, limit: number): Promise<InspirationPageData> {
  const query = new URLSearchParams({ offset: String(offset), limit: String(limit) });
  const result = await client.read({
    path: `/api/inspirations?${query}`,
    tool: 'read_inspiration_page',
    arguments: { offset, limit },
  });
  return inspirationPageSchema.parse(result);
}

function parseContentResult(value: unknown): SiteContent {
  return siteContentSchema.parse((value as { content?: unknown }).content);
}

async function requestError(response: Response, fallback: string): Promise<Error> {
  try {
    const result = (await response.json()) as { error?: string };
    return new Error(result.error || fallback);
  } catch {
    return new Error(fallback);
  }
}

async function saveSiteContent(nextContent: SiteContent): Promise<SiteContent> {
  let saved: SiteContent;
  if (client.mode === 'web') {
    const response = await fetch('/api/admin/content', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextContent),
    });
    if (!response.ok) throw await requestError(response, '保存失败');
    saved = parseContentResult(await response.json());
  } else {
    const result = await client.callTool({
      name: 'save_site_content',
      arguments: { content: nextContent },
    });
    if (result.isError) throw new Error('保存失败，请确认当前账号是管理员。');
    saved = parseContentResult(result.structuredContent);
  }
  content = saved;
  paint();
  return saved;
}

async function saveContentPatch(patch: ContentPatchValue): Promise<SiteContent> {
  let saved: SiteContent;
  if (client.mode === 'web') {
    const response = await fetch('/api/admin/content-patch', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!response.ok) throw await requestError(response, '保存失败');
    saved = parseContentResult(await response.json());
  } else {
    const result = await client.callTool({
      name: 'save_content_patch',
      arguments: patch,
    });
    if (result.isError) throw new Error('保存失败，请确认当前账号是管理员。');
    saved = parseContentResult(result.structuredContent);
  }
  content = saved;
  paint();
  return saved;
}

async function saveImageModels(
  imageModels: NonNullable<SiteContent['imageModels']>,
): Promise<SiteContent> {
  let saved: SiteContent;
  if (client.mode === 'web') {
    const response = await fetch('/api/admin/image-models', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(imageModels),
    });
    if (!response.ok) throw await requestError(response, '模型配置保存失败');
    saved = parseContentResult(await response.json());
  } else {
    const result = await client.callTool({
      name: 'save_image_models',
      arguments: { imageModels },
    });
    if (result.isError) throw new Error('模型配置保存失败，请确认当前账号是管理员。');
    saved = parseContentResult(result.structuredContent);
  }
  content = saved;
  paint();
  return saved;
}

async function uploadStyleImage(
  styleId: string,
  kind: StyleImageKind,
  file: File,
): Promise<SiteContent> {
  if (file.size > 5 * 1024 * 1024) throw new Error('图片不能超过 5MB');
  let saved: SiteContent;
  if (client.mode === 'web') {
    const response = await fetch(`/api/admin/images/${encodeURIComponent(styleId)}/${kind}`, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file,
    });
    if (!response.ok) throw await requestError(response, '图片上传失败');
    saved = parseContentResult(await response.json());
  } else {
    const preparation = await client.callTool({
      name: 'prepare_style_image_upload',
      arguments: { styleId, kind, mimeType: file.type },
    });
    const uploadUrl = (preparation.structuredContent as { uploadUrl?: unknown } | undefined)?.uploadUrl;
    if (preparation.isError || typeof uploadUrl !== 'string') {
      throw new Error('图片上传准备失败，请确认当前账号是管理员。');
    }
    const response = await fetch(uploadUrl, {
      method: 'PUT',
      // CORS 安全类型可避免预检请求在到达应用前被托管鉴权层拦截。
      headers: { 'Content-Type': 'text/plain' },
      body: file,
    });
    if (!response.ok) throw await requestError(response, '图片上传失败');
    saved = parseContentResult(await response.json());
  }
  content = saved;
  paint();
  return saved;
}

async function deleteStyleImage(styleId: string, kind: StyleImageKind): Promise<SiteContent> {
  let saved: SiteContent;
  if (client.mode === 'web') {
    const response = await fetch(`/api/admin/images/${encodeURIComponent(styleId)}/${kind}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw await requestError(response, '图片移除失败');
    saved = parseContentResult(await response.json());
  } else {
    const result = await client.callTool({
      name: 'delete_style_image',
      arguments: { styleId, kind },
    });
    if (result.isError) throw new Error('图片移除失败');
    saved = parseContentResult(result.structuredContent);
  }
  content = saved;
  paint();
  return saved;
}

function adjustFavoriteCount(styleId: string, difference: number): void {
  content = {
    ...content,
    styles: content.styles.map((style) =>
      style.id === styleId
        ? { ...style, favoriteCount: Math.max(0, style.favoriteCount + difference) }
        : style,
    ),
  };
}

async function saveRecipe(recipe: RecipeInput): Promise<void> {
  const isNewFavorite = !data.recipes.some((item) => item.styleId === recipe.styleId);
  if (client.mode === 'web') {
    const response = await fetch('/api/recipes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(recipe),
    });
    if (!response.ok) throw new Error('保存失败');
    data = normalizeState(stateSchema.parse(await response.json()));
  } else {
    const result = await client.callTool({ name: 'save_recipe', arguments: recipe });
    if (result.isError) throw new Error('保存失败');
    data = normalizeState(stateSchema.parse(result.structuredContent));
  }
  if (isNewFavorite) adjustFavoriteCount(recipe.styleId, 1);
  trackAnalytics({
    eventName: 'recipe_save',
    path: window.location.hash.replace(/^#/, '').split('?')[0] || '/',
    styleId: recipe.styleId,
    model: recipe.model,
    subjectPresetId: recipe.subjectPresetId,
    result: 'success',
  });
  paint();
}

async function removeRecipe(id: string): Promise<void> {
  const removedRecipe = data.recipes.find((recipe) => recipe.id === id);
  if (client.mode === 'web') {
    const response = await fetch(`/api/recipes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('移除失败');
    data = normalizeState(stateSchema.parse(await response.json()));
  } else {
    const result = await client.callTool({ name: 'remove_recipe', arguments: { id } });
    if (result.isError) throw new Error('移除失败');
    data = normalizeState(stateSchema.parse(result.structuredContent));
  }
  if (removedRecipe && !data.recipes.some((recipe) => recipe.styleId === removedRecipe.styleId)) {
    adjustFavoriteCount(removedRecipe.styleId, -1);
  }
  if (removedRecipe) {
    trackAnalytics({
      eventName: 'recipe_remove',
      path: window.location.hash.replace(/^#/, '').split('?')[0] || '/',
      styleId: removedRecipe.styleId,
      model: removedRecipe.model,
      subjectPresetId: removedRecipe.subjectPresetId,
      result: 'success',
    });
  }
  paint();
}

async function copyToTrae(request: GenerationRequest): Promise<CopyGenerationResult> {
  return await copyText(buildGenerationMessage(request)) ? 'copied' : 'failed';
}

async function boot(): Promise<void> {
  paint();
  try {
    await client.ready;
    assetBase = client.mode === 'web' ? window.location.origin : await readAssetBase();
    [user, content] = await Promise.all([readUser(), readSiteContent()]);
    applyFontFaces(assetBase);
    booted = true;
    paint();
  } catch (error) {
    const status = (error as { status?: number }).status;
    failure = client.mode === 'web' && status === 401 ? 'login' : 'error';
    paint();
  }
}

configureAnalytics(sendAnalyticsEvent);
void boot();

window.addEventListener('beforeunload', () => {
  client.dispose();
});
