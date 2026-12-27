import type { ImageModelConfig, ImageModelTarget, ModelKey } from './types.js';

export const GPT_IMAGE_MODEL_IDS = ['gpt-image-2.6-flare', 'gpt-image-2.6-sunburst'] as const;
export const NANO_BANANA_MODEL_IDS = ['gemini-nano-banana-3'] as const;

export interface ImageModelVersion {
  id: string;
  label: string;
  target: ImageModelTarget;
}

interface ImageModelFamily {
  label: string;
  versions: readonly ImageModelVersion[];
}

export const IMAGE_MODELS: Record<ModelKey, ImageModelFamily> = {
  seedream: {
    label: 'Seedream',
    versions: [
      { id: '5.0', label: 'Seedream 5.0', target: { model: 'seedream', seedreamVersion: '5.0' } },
      { id: '5.5', label: 'Seedream 5.5', target: { model: 'seedream', seedreamVersion: '5.5' } },
    ],
  },
  gpt: {
    label: 'GPT Image',
    versions: [
      { id: GPT_IMAGE_MODEL_IDS[0], label: 'GPT Image 2.6 Flare', target: { model: 'gpt', modelId: GPT_IMAGE_MODEL_IDS[0] } },
      { id: GPT_IMAGE_MODEL_IDS[1], label: 'GPT Image 2.6 Sunburst', target: { model: 'gpt', modelId: GPT_IMAGE_MODEL_IDS[1] } },
    ],
  },
  nano: {
    label: 'Nano Banana',
    versions: [
      { id: NANO_BANANA_MODEL_IDS[0], label: 'Nano Banana 3', target: { model: 'nano', modelId: NANO_BANANA_MODEL_IDS[0] } },
    ],
  },
};

export const DEFAULT_IMAGE_MODELS: readonly ImageModelConfig[] = [
  { model: 'seedream', enabled: true, versions: ['5.0', '5.5'], defaultVersion: '5.0' },
];

export const BUILTIN_IMAGE_MODELS: ImageModelConfig[] = [
  ...DEFAULT_IMAGE_MODELS,
  { model: 'gpt', enabled: true, versions: [GPT_IMAGE_MODEL_IDS[0]], defaultVersion: GPT_IMAGE_MODEL_IDS[0] },
];

export interface AvailableImageModel {
  model: ModelKey;
  label: string;
  versions: ImageModelVersion[];
  defaultVersion: ImageModelVersion;
}

export function getAvailableImageModels(
  configuration: readonly ImageModelConfig[] = DEFAULT_IMAGE_MODELS,
): AvailableImageModel[] {
  return configuration.flatMap((entry) => {
    if (!entry.enabled) return [];
    const family = IMAGE_MODELS[entry.model];
    const versions = family.versions.filter((version) => entry.versions.includes(version.id));
    const defaultVersion = versions.find((version) => version.id === entry.defaultVersion) ?? versions[0];
    if (!defaultVersion) return [];
    return [{ model: entry.model, label: family.label, versions, defaultVersion }];
  });
}

export function getConfiguredImageModel(
  configuration: readonly ImageModelConfig[] | undefined,
  model: ModelKey,
  version?: string,
): ImageModelTarget | undefined {
  const family = getAvailableImageModels(configuration).find((entry) => entry.model === model);
  return version === undefined
    ? family?.defaultVersion.target
    : family?.versions.find((entry) => entry.id === version)?.target;
}
