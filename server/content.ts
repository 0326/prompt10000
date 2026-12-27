import { BUILTIN_IMAGE_MODELS } from '../shared/image-models.js';
import { randomUUID } from 'node:crypto';
import { ANCHOR_SUBJECT, CATEGORY_OPTIONS, OTHER_STYLES, isOtherStyle, ALL_STYLES, sortStyleItems } from '../shared/catalog.js';
import { parseStoredState, siteContentSchema, type ContentPatchValue, type SiteContentValue } from '../shared/schema.js';
import type { ModelKey, SiteContent, SubjectPresetId } from '../shared/types.js';
import { databaseConfigured, databaseFetch } from './database.js';

export type StyleImageKind = 'ip' | 'case' | `ip:${ModelKey}` | `ip:${ModelKey}:${SubjectPresetId}`;

export function modelImageKind(model: ModelKey, subject?: SubjectPresetId): StyleImageKind {
  return subject ? `ip:${model}:${subject}` : `ip:${model}`;
}

function isModelImageKind(kind: string): boolean {
  return kind.startsWith('ip:');
}

type ImageMimeType = 'image/png' | 'image/jpeg' | 'image/webp';

interface ImageUploadSession {
  styleId: string;
  kind: StyleImageKind;
  mimeType: ImageMimeType;
  subject: string;
  expiresAt: number;
}

export async function createImageUploadSession(
  styleId: string,
  kind: StyleImageKind,
  mimeType: ImageMimeType,
  subject: string,
): Promise<string> {
  const token = randomUUID();
  await databaseFetch('/rest/v1/site_content', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({
      id: `image-upload-${token}`,
      payload: { styleId, kind, mimeType, subject, expiresAt: Date.now() + 5 * 60 * 1000 },
      updated_at: new Date().toISOString(),
    }),
  });
  return token;
}

export async function consumeImageUploadSession(token: string): Promise<ImageUploadSession | null> {
  const query = new URLSearchParams({ id: `eq.image-upload-${token}`, select: 'payload', limit: '1' });
  const response = await databaseFetch(`/rest/v1/site_content?${query}`);
  const rows = await response.json() as { payload?: unknown }[];
  const session = rows[0]?.payload as Partial<ImageUploadSession> | undefined;
  if (!session) return null;
  await databaseFetch(`/rest/v1/site_content?${new URLSearchParams({ id: `eq.image-upload-${token}` })}`, { method: 'DELETE' });
  if (
    typeof session.styleId !== 'string' ||
    typeof session.kind !== 'string' ||
    typeof session.mimeType !== 'string' ||
    typeof session.subject !== 'string' ||
    typeof session.expiresAt !== 'number' ||
    session.expiresAt < Date.now()
  ) return null;
  return session as ImageUploadSession;
}

const DEFAULT_CONTENT = siteContentSchema.parse({
  categories: CATEGORY_OPTIONS,
  styles: ALL_STYLES,
  imageModels: BUILTIN_IMAGE_MODELS,
});

export function withCurrentDefaultSubject(content: SiteContent): SiteContent {
  return {
    ...content,
    styles: content.styles.map((style) => ({
      ...style,
      defaultSubject: isOtherStyle(style) ? style.defaultSubject : ANCHOR_SUBJECT,
    })),
  };
}

interface ImageKey {
  style_id: string;
  kind: StyleImageKind;
  updated_at: string;
}

const BUILTIN_STYLE_MAP = new Map(ALL_STYLES.map((style) => [style.id, style]));

function hydrateLegacyContent(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { styles?: unknown[] }).styles)) {
    return raw;
  }
  const record = raw as { styles: unknown[] };
  return {
    ...record,
    styles: record.styles.map((entry, index) => {
      if (!entry || typeof entry !== 'object') return entry;
      const item = entry as { id?: unknown; kernel?: unknown; sortOrder?: unknown };
      const builtin = typeof item.id === 'string' ? BUILTIN_STYLE_MAP.get(item.id) : undefined;
      const ordered = {
        ...item,
        sortOrder:
          typeof item.sortOrder === 'number' ? item.sortOrder : (builtin?.sortOrder ?? index + 1),
        favoriteCount: 0,
      };
      if (!item.kernel || typeof item.kernel !== 'object') return ordered;
      const kernel = item.kernel as Record<string, unknown>;
      const rawColorPalette = kernel.colorPalette;
      const normalizedColorPalette =
        typeof rawColorPalette === 'string'
          ? rawColorPalette
          : rawColorPalette &&
              typeof rawColorPalette === 'object' &&
              typeof (rawColorPalette as { name?: unknown }).name === 'string'
            ? (rawColorPalette as { name: string }).name
            : (builtin?.kernel.colorPalette ?? '');
      return {
        ...ordered,
        kernel: {
          ...kernel,
          actionAndExpression:
            kernel.actionAndExpression === undefined
              ? (builtin?.kernel.actionAndExpression ?? '')
              : kernel.actionAndExpression,
          sceneAndProps:
            kernel.sceneAndProps === undefined
              ? (builtin?.kernel.sceneAndProps ?? '')
              : kernel.sceneAndProps,
          colorPalette: normalizedColorPalette,
        },
      };
    }),
  };
}

export async function readRawContent(): Promise<SiteContent> {
  if (!databaseConfigured()) return DEFAULT_CONTENT;
  const query = new URLSearchParams({ id: 'eq.catalog', select: 'payload', limit: '1' });
  const response = await databaseFetch(`/rest/v1/site_content?${query}`);
  const rows = (await response.json()) as { payload: unknown }[];
  const content = rows[0]
    ? siteContentSchema.parse(hydrateLegacyContent(rows[0].payload))
    : DEFAULT_CONTENT;
  // Upgrade pre-import catalogs once, preserving explicitly configured models.
  if (!content.styles.some(isOtherStyle)) {
    const additions = OTHER_STYLES.filter((item) =>
      content.categories.some((category) => category.id === item.category) &&
      !content.styles.some((style) => style.id === item.id));
    content.styles = [...additions, ...content.styles].map((style, i) => ({ ...style, sortOrder: i + 1 }));
  }
  content.imageModels ??= BUILTIN_IMAGE_MODELS;
  return withCurrentDefaultSubject(content);
}

async function listImageKeys(): Promise<ImageKey[]> {
  if (!databaseConfigured()) return [];
  const query = new URLSearchParams({ select: 'style_id,kind,updated_at' });
  const response = await databaseFetch(`/rest/v1/style_images?${query}`);
  return (await response.json()) as ImageKey[];
}

function imageUrl(image: ImageKey): string {
  return `/images/${encodeURIComponent(image.style_id)}/${encodeURIComponent(image.kind)}?v=${encodeURIComponent(image.updated_at)}`;
}

export function countStyleFavorites(payloads: unknown[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const payload of payloads) {
    const styleIds = new Set(parseStoredState(payload).recipes.map((recipe) => recipe.styleId));
    for (const styleId of styleIds) counts[styleId] = (counts[styleId] ?? 0) + 1;
  }
  return counts;
}

async function readFavoriteCounts(): Promise<Record<string, number>> {
  if (!databaseConfigured()) return {};
  const query = new URLSearchParams({ select: 'payload' });
  const response = await databaseFetch(`/rest/v1/user_states?${query}`);
  const rows = (await response.json()) as { payload: unknown }[];
  return countStyleFavorites(rows.map((row) => row.payload));
}

export async function readContent(): Promise<SiteContent> {
  const [content, images, favoriteCounts] = await Promise.all([
    readRawContent(),
    listImageKeys(),
    readFavoriteCounts(),
  ]);
  const imageMap = new Map(images.map((image) => [`${image.style_id}:${image.kind}`, imageUrl(image)]));
  type ModelImageEntry = Partial<Record<ModelKey, Partial<Record<SubjectPresetId, string>>>>;
  const modelImageMap = new Map<string, ModelImageEntry>();
  for (const image of images) {
    if (!isModelImageKind(image.kind)) continue;
    const segments = image.kind.slice(3).split(':');
    const model = segments[0] as ModelKey;
    const subject = (segments[1] ?? 'seed') as SubjectPresetId;
    const existingStyle = modelImageMap.get(image.style_id) ?? {};
    const existingModel = existingStyle[model] ?? {};
    modelImageMap.set(image.style_id, {
      ...existingStyle,
      [model]: { ...existingModel, [subject]: imageUrl(image) },
    });
  }
  return {
    ...content,
    styles: sortStyleItems(content.styles.map((style) => ({
      ...style,
      favoriteCount: favoriteCounts[style.id] ?? 0,
      modelImages: isOtherStyle(style) ? style.modelImages : modelImageMap.get(style.id),
      ipImage: imageMap.get(`${style.id}:ip`) ?? style.ipImage,
      caseImage: imageMap.get(`${style.id}:case`) ?? style.caseImage,
    }))),
  };
}

async function persistContent(next: SiteContentValue): Promise<void> {
  await databaseFetch('/rest/v1/site_content', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      id: 'catalog',
      payload: next,
      updated_at: new Date().toISOString(),
    }),
  });
}

async function removeStyleImages(styleIds: string[]): Promise<void> {
  await Promise.all(styleIds.map(async (styleId) => {
    const query = new URLSearchParams({ style_id: `eq.${styleId}` });
    await databaseFetch(`/rest/v1/style_images?${query}`, { method: 'DELETE' });
  }));
}

export async function saveContentPatch(patch: ContentPatchValue): Promise<SiteContent> {
  const current = await readRawContent();
  const updated = new Map((patch.styles ?? []).map((style) => [style.id, style]));
  const removed = new Set(patch.removedStyleIds ?? []);
  const styles = current.styles
    .filter((style) => !removed.has(style.id))
    .map((style) => {
      const nextStyle = updated.get(style.id);
      if (!nextStyle) return style;
      updated.delete(style.id);
      return nextStyle;
    })
    .concat([...updated.values()])
    .map((style) => ({
      ...style,
      defaultSubject: isOtherStyle(style) ? style.defaultSubject : ANCHOR_SUBJECT,
      favoriteCount: 0,
      ipImage: current.styles.find((item) => item.id === style.id)?.ipImage ?? null,
      caseImage: current.styles.find((item) => item.id === style.id)?.caseImage ?? null,
    }));
  const next = siteContentSchema.parse({
    ...current,
    categories: patch.categories ?? current.categories,
    styles,
  });
  await persistContent(next);
  if (removed.size > 0) await removeStyleImages([...removed]);
  return readContent();
}

export async function saveImageModels(
  imageModels: SiteContentValue['imageModels'],
): Promise<SiteContent> {
  const current = await readRawContent();
  const next = siteContentSchema.parse({ ...current, imageModels });
  await persistContent(next);
  return readContent();
}

export async function saveContent(input: SiteContentValue): Promise<SiteContent> {
  const current = await readRawContent();
  const currentStyles = new Map(current.styles.map((style) => [style.id, style]));
  const next = siteContentSchema.parse({
    categories: input.categories,
    imageModels: input.imageModels ?? current.imageModels,
    styles: input.styles.map((style) => ({
      ...style,
      defaultSubject: isOtherStyle(style) ? style.defaultSubject : ANCHOR_SUBJECT,
      favoriteCount: 0,
      ipImage: currentStyles.get(style.id)?.ipImage ?? null,
      caseImage: currentStyles.get(style.id)?.caseImage ?? null,
    })),
  });
  await persistContent(next);
  const nextIds = new Set(next.styles.map((style) => style.id));
  const removedIds = current.styles.map((style) => style.id).filter((id) => !nextIds.has(id));
  if (removedIds.length > 0) await removeStyleImages(removedIds);
  return readContent();
}

export async function saveStyleImage(
  styleId: string,
  kind: StyleImageKind,
  mimeType: string,
  bytes: Buffer,
): Promise<void> {
  await databaseFetch('/rest/v1/style_images', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({
      style_id: styleId,
      kind,
      mime_type: mimeType,
      data: bytes.toString('base64'),
      updated_at: new Date().toISOString(),
    }),
  });
}

export async function getStyleImage(
  styleId: string,
  kind: StyleImageKind,
): Promise<{ mimeType: string; bytes: Buffer } | null> {
  if (!databaseConfigured()) return null;
  const query = new URLSearchParams({
    style_id: `eq.${styleId}`,
    kind: `eq.${kind}`,
    select: 'mime_type,data',
    limit: '1',
  });
  const response = await databaseFetch(`/rest/v1/style_images?${query}`);
  const rows = (await response.json()) as { mime_type: string; data: string }[];
  if (!rows[0]) return null;
  return { mimeType: rows[0].mime_type, bytes: Buffer.from(rows[0].data, 'base64') };
}

export async function deleteStyleImage(styleId: string, kind: StyleImageKind): Promise<void> {
  const query = new URLSearchParams({ style_id: `eq.${styleId}`, kind: `eq.${kind}` });
  await databaseFetch(`/rest/v1/style_images?${query}`, { method: 'DELETE' });
}
