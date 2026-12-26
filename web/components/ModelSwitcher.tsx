import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { IMAGE_MODELS, type AvailableImageModel, type ImageModelVersion } from '../../shared/image-models.js';
import type { ModelKey } from '../../shared/types.js';
import { Icon } from '../icons.js';
import { useAsset } from '../asset.js';
import { NO_MODEL_SAMPLES_LABEL } from '../image-model-availability.js';
import { MODEL_LOGOS } from '../model-branding.js';

export interface ImageModelSelection {
  options: readonly AvailableImageModel[];
  disabledModels?: readonly ModelKey[];
  family: AvailableImageModel;
  version: ImageModelVersion;
  onSelect: (model: ModelKey, version?: string) => void;
}

export function ModelLogo({ model, size = 18 }: { model: ModelKey; size?: number }) {
  const asset = useAsset();
  return (
    <img
      src={asset(MODEL_LOGOS[model])}
      alt=""
      width={size}
      height={size}
      className={`pointer-events-none shrink-0 object-contain ${model === 'gpt' ? 'scale-[2]' : ''}`}
    />
  );
}

export function ModelSwitcher({
  selection,
  tone,
}: {
  selection: ImageModelSelection;
  tone: 'banner' | 'workbench';
}) {
  const { family, options: selectableOptions, onSelect } = selection;
  const options = [
    ...selectableOptions.map(({ model, label }) => ({ model, label, disabled: false })),
    ...(selection.disabledModels ?? []).map((model) => ({ model, label: IMAGE_MODELS[model].label, disabled: true })),
  ];
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const triggerShape = tone === 'banner'
    ? 'rounded-lg border-[color:var(--banner-border)] bg-white/[0.85] text-[color:var(--banner-ink)] hover:bg-white focus-visible:ring-[color:var(--banner-accent)]'
    : 'rounded-full border-light-outline-variant bg-white text-light-on-surface hover:border-light-primary focus-visible:ring-light-primary';
  const accentText = tone === 'banner' ? 'text-[color:var(--banner-accent)]' : 'text-light-primary';

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  if (options.length < 2) {
    return (
      <span className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 font-label text-label-sm leading-tight ${triggerShape}`}>
        <ModelLogo model={family.model} />
        {family.label}
      </span>
    );
  }

  function openMenu() {
    setActiveIndex(Math.max(0, selectableOptions.findIndex((item) => item.model === family.model)));
    setOpen(true);
  }

  function selectModel(model: ModelKey) {
    onSelect(model);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openMenu();
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const count = selectableOptions.length;
      setActiveIndex((index) => (index + step + count) % count);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const option = selectableOptions[activeIndex];
      if (option) selectModel(option.model);
    }
  }

  return (
    <div ref={containerRef} className={`relative inline-flex shrink-0 ${tone === 'workbench' ? 'ml-auto' : ''}`} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`选择模型，当前 ${family.label}`}
        onClick={() => {
          if (open) setOpen(false);
          else openMenu();
        }}
        className={`inline-flex items-center gap-1.5 border px-2 py-1.5 font-label text-label-sm leading-tight shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 ${triggerShape}`}
      >
        <ModelLogo model={family.model} />
        <span className="whitespace-nowrap">{family.label}</span>
        <Icon
          name="expand_more"
          className={`text-[16px] ${accentText} transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="出图模型"
          className={`absolute top-full z-50 mt-1.5 w-full min-w-[216px] overflow-hidden rounded-xl border border-light-outline-variant bg-white p-1 shadow-[0_12px_32px_rgba(23,32,52,0.16)] ${tone === 'banner' ? 'left-0' : 'right-0'}`}
        >
          {options.map((option, index) => {
            const selected = option.model === family.model;
            return (
              <button
                key={option.model}
                type="button"
                role="option"
                aria-selected={selected}
                aria-disabled={option.disabled || undefined}
                disabled={option.disabled}
                onPointerMove={option.disabled ? undefined : () => setActiveIndex(index)}
                onClick={option.disabled ? undefined : () => selectModel(option.model)}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left font-label text-label-sm transition-colors ${
                  activeIndex === index ? 'bg-light-surface-container-low' : ''
                } ${selected ? accentText : 'text-light-on-surface'} disabled:cursor-not-allowed disabled:text-light-on-surface-variant`}
              >
                <ModelLogo model={option.model} size={20} />
                <span className="flex-1 whitespace-nowrap">{option.label}</span>
                {option.disabled && <span className="whitespace-nowrap type-caption">{NO_MODEL_SAMPLES_LABEL}</span>}
                {selected && <Icon name="check" className={`text-[16px] ${accentText}`} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
