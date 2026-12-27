export type ModelKey = 'seedream' | 'gpt' | 'nano';

export type StyleCategoryId = string;

export type StyleSortMode = 'time' | 'favorites';

export interface CategoryOption {
  id: StyleCategoryId;
  label: string;
  dotColor: string;
  hex: string;
}

export type DeliverableMode = 'poster' | 'sticker' | 'reference';

export type SeedreamVersionTarget = '5.0' | '5.5';
export type GptImageModelId = 'gpt-image-2.6-flare' | 'gpt-image-2.6-sunburst';
export type NanoBananaModelId = 'gemini-nano-banana-3';

export type ImageModelTarget =
  | { model: 'seedream'; seedreamVersion: SeedreamVersionTarget }
  | { model: 'gpt'; modelId: GptImageModelId }
  | { model: 'nano'; modelId: NanoBananaModelId };

export interface ImageModelConfig {
  model: ModelKey;
  enabled: boolean;
  versions: string[];
  defaultVersion?: string;
}

export type SubjectPresetId = 'seed' | 'trae' | 'kitty' | 'hajimi' | 'other';

export interface SubjectPreset {
  id: SubjectPresetId;
  name: string;
  badge: string;
  summary: string;
  prompt: string;
  anchorFeatures: string[];
  source?: string;
}

export type AssetStatus = 'draft' | 'seedream-verified';

export type AspectRatioOption = '3:4' | '1:1' | '16:9' | '4:3' | '9:16' | '2:3' | '3:2' | '21:9';

export interface StyleAestheticKernel {
  genre: string;
  styleAndMaterial: string;
  actionAndExpression: string;
  sceneAndProps: string;
  compositionAndMargin: string;
  lightingAndCamera: string;
  colorPalette: string;
  exclusions: string;
}

export interface StyleItem {
  id: string;
  sortOrder: number;
  favoriteCount: number;
  category: StyleCategoryId;
  subCategory: string;
  title: string;
  caseTitle: string;
  ipImage: string | null;
  caseImage: string | null;
  modelImages?: Partial<Record<ModelKey, Partial<Record<SubjectPresetId, string>>>>;
  assetStatus: AssetStatus;
  tags: string[];
  supportsSticker: boolean;
  supportsTypography: boolean;
  defaultSubject: string;
  defaultTypo: string;
  defaultAspectRatio: AspectRatioOption;
  kernel: StyleAestheticKernel;
}

export interface SiteContent {
  categories: CategoryOption[];
  styles: StyleItem[];
  imageModels?: ImageModelConfig[];
}

export interface StyleOverrides {
  lighting?: string;
  colorPalette?: string;
  composition?: string;
}

export interface PromptInput {
  style: StyleItem;
  mode: DeliverableMode;
  subjectPresetId?: SubjectPresetId;
  subject: string;
  action?: string;
  scene?: string;
  typography: string;
  aspectRatio: AspectRatioOption;
  dieCutBorder?: boolean;
  overrides?: StyleOverrides;
}

export type SeedreamCompilePromptInput = PromptInput & {
  model?: 'seedream';
  seedreamVersion: SeedreamVersionTarget;
};

export type GptImageCompilePromptInput = PromptInput & {
  model: 'gpt';
  modelId: GptImageModelId;
};

export type NanoBananaCompilePromptInput = PromptInput & {
  model: 'nano';
  modelId: NanoBananaModelId;
};

export type CompilePromptInput = SeedreamCompilePromptInput | GptImageCompilePromptInput | NanoBananaCompilePromptInput;

export type PromptSegmentKind =
  | 'skeleton'
  | 'style'
  | 'subject'
  | 'action'
  | 'scene'
  | 'typography'
  | 'lighting'
  | 'color'
  | 'composition'
  | 'engineering'
  | 'exclusion';

export interface PromptSegment {
  kind: PromptSegmentKind;
  label: string;
  text: string;
}

export interface CompileWarning {
  code:
    | 'over-300-chars'
    | 'stripped-invalid-tokens'
    | 'v50-typo-length'
    | 'v55-alpha-selected'
    | 'v50-ref-rounds';
  level: 'info' | 'warn';
  message: string;
}

export interface SeedreamRecommendedSettings {
  modelVersion: SeedreamVersionTarget;
  aspectRatio: AspectRatioOption;
  resolution: '1K' | '2K' | '4K';
  backgroundMode: 'transparent-png' | 'solid-white' | 'scene';
  referenceImagesTip: string;
}

export interface GptImageRecommendedSettings {
  model: GptImageModelId;
  aspectRatio: AspectRatioOption;
  size: string;
  quality: 'medium' | 'high';
  background: 'auto' | 'transparent';
  output_format: 'png';
  referenceImagesTip: string;
}

export interface NanoBananaRecommendedSettings {
  model: NanoBananaModelId;
  apiVersion: 'v1beta';
  aspectRatio: AspectRatioOption;
  imageSize: '1K' | '2K' | '4K' | '8K';
  thinkingLevel: 'minimal' | 'medium' | 'high';
  background: 'auto' | 'opaque' | 'transparent';
  mimeType: 'image/png';
  referenceImagesTip: string;
}

export type RecommendedSettings = SeedreamRecommendedSettings | GptImageRecommendedSettings | NanoBananaRecommendedSettings;

export interface CompilePromptOutput {
  segments: PromptSegment[];
  full: string;
  subjectText: string;
  actionText: string;
  sceneText: string;
  typoText: string;
  charCount: number;
  maxRecommendedChars: 300 | null;
  isOverLimit: boolean;
  strippedTokens: string[];
  warnings: CompileWarning[];
  recommendedSettings: RecommendedSettings;
}
