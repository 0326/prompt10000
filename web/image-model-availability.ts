import { ENABLED_SUBJECT_PRESET_IDS, staticModelPreviewImage } from '../shared/catalog.js';
import { getAvailableImageModels } from '../shared/image-models.js';
import type { ImageModelConfig, ModelKey, StyleItem } from '../shared/types.js';
import type { AvailableImageModel } from '../shared/image-models.js';

export const NO_MODEL_SAMPLES_LABEL = '暂无样图';

function hasModelImageForAnySubject(style: StyleItem, model: ModelKey): boolean {
  const bySubject = style.modelImages?.[model];
  if (bySubject && Object.values(bySubject).some(Boolean)) return true;
  return ENABLED_SUBJECT_PRESET_IDS.some((subject) =>
    Boolean(staticModelPreviewImage(style.id, model, subject)),
  );
}

export function hasModelSamples(model: ModelKey, styles: readonly StyleItem[]): boolean {
  if (model === 'seedream') {
    return styles.some((style) => Boolean(style.ipImage || style.caseImage || hasModelImageForAnySubject(style, 'seedream')));
  }
  return styles.some((style) => hasModelImageForAnySubject(style, model));
}

function configuredModels(configuration?: readonly ImageModelConfig[]) {
  return getAvailableImageModels(configuration);
}

/** 默认优先 GPT Image，其次 Seedream，最后回落到第一个可选项。 */
export function pickImageModelFamily(
  options: readonly AvailableImageModel[],
  requested?: ModelKey,
): AvailableImageModel | undefined {
  return (
    options.find((entry) => entry.model === requested) ??
    options.find((entry) => entry.model === 'gpt') ??
    options.find((entry) => entry.model === 'seedream') ??
    options[0]
  );
}

export function getSelectableImageModels(
  configuration?: readonly ImageModelConfig[],
  styles: readonly StyleItem[] = [],
) {
  const configured = configuredModels(configuration);
  if (styles.length === 0) return configured;
  const selectable = configured.filter(({ model }) => hasModelSamples(model, styles));
  return selectable.length ? selectable : configured;
}

export function getDisabledImageModels(
  configuration: readonly ImageModelConfig[] | undefined,
  styles: readonly StyleItem[],
  selectableModels: readonly ModelKey[],
): ModelKey[] {
  return configuredModels(configuration)
    .filter(({ model }) => !selectableModels.includes(model) && !hasModelSamples(model, styles))
    .map(({ model }) => model);
}
