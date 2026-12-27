import { BUILTIN_IMAGE_MODELS } from '../shared/image-models.js';
import { createContext, useContext } from 'react';
import { CATEGORY_OPTIONS, ALL_STYLES } from '../shared/catalog.js';
import { siteContentSchema, type ContentPatchValue } from '../shared/schema.js';
import type { ModelKey, SiteContent, SubjectPresetId } from '../shared/types.js';

export type StyleImageKind = 'ip' | 'case' | `ip:${ModelKey}` | `ip:${ModelKey}:${SubjectPresetId}`;

export interface ContentContextValue {
  content: SiteContent;
  saveContent: (content: SiteContent) => Promise<SiteContent>;
  saveContentPatch: (patch: ContentPatchValue) => Promise<SiteContent>;
  saveImageModels: (imageModels: NonNullable<SiteContent['imageModels']>) => Promise<SiteContent>;
  uploadImage: (styleId: string, kind: StyleImageKind, file: File) => Promise<SiteContent>;
  deleteImage: (styleId: string, kind: StyleImageKind) => Promise<SiteContent>;
}

export const DEFAULT_SITE_CONTENT = siteContentSchema.parse({
  categories: CATEGORY_OPTIONS,
  styles: ALL_STYLES,
  imageModels: BUILTIN_IMAGE_MODELS,
});

export const ContentContext = createContext<ContentContextValue | null>(null);

export function useContent(): ContentContextValue {
  const value = useContext(ContentContext);
  if (!value) throw new Error('ContentContext is unavailable.');
  return value;
}
