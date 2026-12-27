import { z } from 'zod';
import { modelKeySchema, subjectPresetIdSchema } from './schema.js';
import type { ModelKey, StyleItem, SubjectPresetId } from './types.js';

export const INSPIRATION_PAGE_SIZE = 12;
export const INSPIRATION_MAX_PAGE_SIZE = 120;

export interface InspirationItem {
  key: string;
  image: string;
  model: ModelKey;
  subject: SubjectPresetId;
  style: Pick<StyleItem, 'id' | 'title' | 'subCategory' | 'tags' | 'favoriteCount'>;
}

export interface InspirationPage {
  items: InspirationItem[];
  total: number;
  offset: number;
  limit: number;
  nextOffset: number | null;
  hasMore: boolean;
}

export const inspirationPageSchema = z.object({
  items: z.array(z.object({
    key: z.string(),
    image: z.string(),
    model: modelKeySchema,
    subject: subjectPresetIdSchema,
    style: z.object({
      id: z.string(),
      title: z.string(),
      subCategory: z.string(),
      tags: z.array(z.string()),
      favoriteCount: z.number(),
    }),
  })),
  total: z.number().int().nonnegative(),
  offset: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
  nextOffset: z.number().int().nonnegative().nullable(),
  hasMore: z.boolean(),
});

function shuffle<T>(list: T[], seed: number): T[] {
  const result = [...list];
  let state = seed;
  for (let index = result.length - 1; index > 0; index -= 1) {
    state = (state * 1103515245 + 12345) % 2147483648;
    const target = state % (index + 1);
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

const INSPIRATION_MODELS = ['seedream', 'gpt', 'nano'] as const;
const INSPIRATION_SUBJECTS = ['seed', 'trae'] as const;

export function buildInspirationPool(styles: StyleItem[]): InspirationItem[] {
  const pool = styles.flatMap((style): InspirationItem[] => {
    const summary = {
      id: style.id,
      title: style.title,
      subCategory: style.subCategory,
      tags: style.tags,
      favoriteCount: style.favoriteCount,
    };
    const variants = new Map<string, InspirationItem>();
    const addVariant = (model: ModelKey, subject: SubjectPresetId, image: string) => {
      const key = `${style.id}-${model}-${subject}`;
      variants.set(key, { key, style: summary, image, model, subject });
    };

    const other = style.modelImages?.gpt?.other;
    if (other) {
      addVariant('gpt', 'other', other);
      return [...variants.values()];
    }
    if (style.ipImage) addVariant('seedream', 'seed', style.ipImage);
    addVariant('seedream', 'trae', `/assets/images/trae/${style.id}.webp`);

    for (const model of INSPIRATION_MODELS) {
      for (const subject of INSPIRATION_SUBJECTS) {
        const image = style.modelImages?.[model]?.[subject];
        if (image) addVariant(model, subject, image);
      }
    }
    return [...variants.values()];
  });
  return shuffle(pool, 17);
}

export function getInspirationPage(styles: StyleItem[], offset: number, limit: number): InspirationPage {
  const pool = buildInspirationPool(styles);
  const safeOffset = Math.max(0, Math.trunc(offset));
  const safeLimit = Math.min(INSPIRATION_MAX_PAGE_SIZE, Math.max(1, Math.trunc(limit)));
  const items = pool.slice(safeOffset, safeOffset + safeLimit);
  const nextOffset = safeOffset + items.length;
  const hasMore = nextOffset < pool.length;
  return {
    items,
    total: pool.length,
    offset: safeOffset,
    limit: safeLimit,
    nextOffset: hasMore ? nextOffset : null,
    hasMore,
  };
}

export function mergeInspirationItems(current: InspirationItem[], incoming: InspirationItem[]): InspirationItem[] {
  const seen = new Set<string>();
  const result: InspirationItem[] = [];
  for (const item of [...current, ...incoming]) {
    if (seen.has(item.key)) continue;
    seen.add(item.key);
    result.push(item);
  }
  return result;
}
