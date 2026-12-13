import { DEFAULT_IMAGE_MODELS, IMAGE_MODELS } from '../../shared/image-models.js';
import type { ImageModelConfig, ModelKey } from '../../shared/types.js';
import { Icon } from '../icons.js';

function editableModels(configuration: readonly ImageModelConfig[]) {
  const missing = (Object.keys(IMAGE_MODELS) as ModelKey[]).filter(
    (model) => !configuration.some((entry) => entry.model === model),
  );
  return [
    ...configuration,
    ...missing.map((model) => {
      const versions = IMAGE_MODELS[model].versions.map((version) => version.id);
      return { model, enabled: false, versions, defaultVersion: versions[0] };
    }),
  ];
}

export function ImageModelSettings({
  configuration,
  onChange,
}: {
  configuration?: ImageModelConfig[];
  onChange: (configuration: ImageModelConfig[]) => void;
}) {
  const entries = editableModels(configuration ?? DEFAULT_IMAGE_MODELS);

  function update(entry: ImageModelConfig, patch: Partial<ImageModelConfig>) {
    onChange(entries.map((current) => current.model === entry.model ? { ...current, ...patch } : current));
  }

  function move(index: number, offset: number) {
    const ordered = [...entries];
    const destination = index + offset;
    if (destination < 0 || destination >= ordered.length) return;
    const entry = ordered.splice(index, 1)[0]!;
    ordered.splice(destination, 0, entry);
    onChange(ordered);
  }

  return (
    <section className="flex flex-col gap-3" aria-label="模型展示配置">
      <p className="font-body text-body-sm text-light-on-surface-variant">
        启用且已上传样图的模型可在前台选择；未上传样图的模型会显示“暂无样图”，完成后台上传后刷新页面即可选择。
      </p>
      {entries.map((entry, index) => {
        const family = IMAGE_MODELS[entry.model];
        const ready = family.versions.length > 0;
        return (
          <article key={entry.model} className="rounded-md border border-light-outline-variant bg-white p-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-title text-title-md text-light-on-surface">{family.label}</h2>
              </div>
              {ready ? (
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-2 font-label text-label-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded accent-light-primary"
                      aria-label={`展示 ${family.label}`}
                      checked={entry.enabled}
                      onChange={(event) => {
                        const versions = entry.versions.length ? entry.versions : family.versions.map((version) => version.id);
                        update(entry, { enabled: event.target.checked, versions, defaultVersion: entry.defaultVersion ?? versions[0] });
                      }}
                    />
                    {'在前台显示'}
                  </label>
                  <div className="flex gap-1">
                    {([-1, 1] as const).map((offset) => (
                      <button
                        key={offset}
                        type="button"
                        aria-label={`${offset === -1 ? '上移' : '下移'} ${family.label}`}
                        disabled={index + offset < 0 || index + offset >= entries.length}
                        onClick={() => move(index, offset)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary disabled:opacity-40"
                      >
                        <Icon name="expand_more" className={`text-[18px] ${offset === -1 ? 'rotate-180' : ''}`} />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <span className="font-label text-label-sm text-light-on-surface-variant">待接入</span>
              )}
            </div>
            {ready && entry.enabled && (
              <div className="mt-3 grid gap-3 border-t border-light-outline-variant pt-3 sm:grid-cols-2">
                <fieldset className="flex min-w-0 flex-col gap-2">
                  <legend className="mb-2 font-label text-label-sm text-light-on-surface">可选版本</legend>
                  {family.versions.map((version) => (
                    <label key={version.id} className="flex cursor-pointer items-center gap-2 font-body text-body-sm">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded accent-light-primary"
                        checked={entry.versions.includes(version.id)}
                        onChange={(event) => {
                          const versions = event.target.checked
                            ? [...entry.versions, version.id]
                            : entry.versions.filter((id) => id !== version.id);
                          const defaultVersion = versions.find((id) => id === entry.defaultVersion) ?? versions[0];
                          update(entry, { versions, defaultVersion });
                        }}
                      />
                      {version.label}
                    </label>
                  ))}
                </fieldset>
                <label className="flex min-w-0 flex-col items-start gap-2 font-label text-label-sm">
                  默认版本
                  <select
                    aria-label={`${family.label} 默认版本`}
                    className="w-full max-w-xs rounded border border-light-outline-variant bg-white px-2.5 py-2 font-body text-body-sm disabled:opacity-50"
                    value={entry.defaultVersion ?? ''}
                    disabled={!entry.versions.length}
                    onChange={(event) => update(entry, { defaultVersion: event.target.value })}
                  >
                    {entry.versions.length === 0 && <option value="">请先选择版本</option>}
                    {family.versions.filter((version) => entry.versions.includes(version.id)).map((version) => (
                      <option key={version.id} value={version.id}>{version.label}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
