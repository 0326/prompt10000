import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { Icon } from '../icons.js';
import type { StyleItem } from '../../shared/types.js';
import { StylePreview, type StylePreviewMode } from './StylePreview.js';

export type StyleCompareMode = 'side-by-side' | 'slider';

interface StyleCompareModalProps {
  styles: [StyleItem, StyleItem];
  previewMode?: StylePreviewMode;
  initialMode?: StyleCompareMode;
  onClose: () => void;
}

function StyleSpecCard({ style, index }: { style: StyleItem; index: number }) {
  return (
    <section className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
      <div className="flex items-start justify-between gap-gutter-sm">
        <div>
          <p className="font-mono text-mono-sm text-light-primary">STYLE {index + 1}</p>
          <h3 className="mt-1 font-title text-title-md text-light-on-surface">
            {style.subCategory}
          </h3>
        </div>
        <span className="rounded-full bg-light-surface-container-low px-2 py-0.5 font-mono type-caption text-light-on-surface-variant">
          {style.assetStatus === 'draft' ? '占位预览' : '5.0 实测'}
        </span>
      </div>

      <dl className="mt-gutter-md flex flex-col gap-gutter-sm">
        <div>
          <dt className="font-label text-label-sm text-light-on-surface-variant">材质工艺</dt>
          <dd className="mt-0.5 font-body text-body-sm text-light-on-surface">
            {style.kernel.styleAndMaterial}
          </dd>
        </div>
        <div>
          <dt className="font-label text-label-sm text-light-on-surface-variant">默认光影</dt>
          <dd className="mt-0.5 font-body text-body-sm text-light-on-surface">
            {style.kernel.lightingAndCamera}
          </dd>
        </div>
        <div>
          <dt className="font-label text-label-sm text-light-on-surface-variant">默认色彩</dt>
          <dd className="mt-0.5 font-body text-body-sm text-light-on-surface">
            {style.kernel.colorPalette}
          </dd>
        </div>
        <div>
          <dt className="font-label text-label-sm text-light-on-surface-variant">构图留白</dt>
          <dd className="mt-0.5 font-body text-body-sm text-light-on-surface">
            {style.kernel.compositionAndMargin}
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function StyleCompareModal({
  styles,
  previewMode = 'ip',
  initialMode = 'side-by-side',
  onClose,
}: StyleCompareModalProps) {
  const [mode, setMode] = useState<StyleCompareMode>(initialMode);
  const [sliderPosition, setSliderPosition] = useState(50);
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [left, right] = styles;

  function moveDivider(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const position = ((event.clientX - bounds.left) / bounds.width) * 100;
    setSliderPosition(Math.max(0, Math.min(100, position)));
  }

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-light-inverse-surface/50 p-0 backdrop-blur-sm sm:items-center sm:p-gutter-lg"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-t-md border border-light-outline-variant bg-light-surface shadow-2xl sm:rounded-md"
      >
        <header className="flex flex-col gap-gutter-sm border-b border-light-outline-variant bg-light-surface-container-lowest p-gutter-md sm:flex-row sm:items-center sm:justify-between sm:p-gutter-lg">
          <div>
            <p className="font-mono text-mono-sm text-light-primary">SAME SUBJECT · STYLE DNA</p>
            <h2 id={titleId} className="mt-1 font-headline text-headline-md text-light-on-surface">
              同主体双画风对比
            </h2>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="inline-flex rounded-full border border-light-outline-variant bg-light-surface-container-low p-1">
              {([
                ['side-by-side', '并排对比'],
                ['slider', '滑动对比'],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  onClick={() => setMode(value)}
                  className={`rounded-full px-gutter-md py-1.5 font-label text-label-sm transition-colors duration-state-change ${
                    mode === value
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label="关闭画风对比"
              ref={closeButtonRef}
              onClick={onClose}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:border-light-primary hover:text-light-primary"
            >
              <Icon className="text-[18px]" name="close" />
            </button>
          </div>
        </header>

        <div className="overflow-y-auto p-gutter-md sm:p-gutter-lg">
          {mode === 'side-by-side' ? (
            <div className="grid grid-cols-2 gap-gutter-sm sm:gap-gutter-lg">
              {styles.map((style, index) => (
                <figure key={style.id} className="min-w-0">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-low">
                    <StylePreview style={style} mode={previewMode} />
                    <span className="absolute left-3 top-3 rounded-full bg-light-inverse-surface/85 px-2.5 py-1 font-mono text-mono-sm text-light-inverse-on-surface backdrop-blur-sm">
                      {index === 0 ? 'A' : 'B'} · {style.subCategory}
                    </span>
                  </div>
                  <figcaption className="mt-gutter-sm font-body text-body-sm text-light-on-surface-variant">
                    {style.title}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-xl">
              <div
                className="relative aspect-[3/4] touch-none select-none cursor-ew-resize overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-low"
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  moveDivider(event);
                }}
                onPointerMove={(event) => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) moveDivider(event);
                }}
                onPointerUp={(event) => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    event.currentTarget.releasePointerCapture(event.pointerId);
                  }
                }}
              >
                <StylePreview style={left} mode={previewMode} />
                <div
                  className="absolute inset-0"
                  style={{ clipPath: `inset(0 0 0 ${sliderPosition}%)` }}
                >
                  <StylePreview style={right} mode={previewMode} />
                </div>
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 z-20 w-0.5 bg-white shadow-[0_0_0_1px_rgba(20,22,28,0.25)]"
                  style={{ left: `${sliderPosition}%` }}
                >
                  <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-light-outline-variant bg-white font-mono type-caption text-light-on-surface shadow-md">
                    A/B
                  </span>
                </div>
                <span className="absolute left-3 top-3 z-30 rounded-full bg-light-inverse-surface/85 px-2.5 py-1 font-mono text-mono-sm text-light-inverse-on-surface backdrop-blur-sm">
                  A · {left.subCategory}
                </span>
                <span className="absolute right-3 top-3 z-30 rounded-full bg-white/90 px-2.5 py-1 font-mono text-mono-sm text-light-on-surface backdrop-blur-sm">
                  B · {right.subCategory}
                </span>
              </div>
              <label className="mt-gutter-md flex items-center gap-gutter-sm font-label text-label-sm text-light-on-surface-variant">
                <span className="shrink-0">左右滑动</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sliderPosition}
                  onChange={(event) => setSliderPosition(Number(event.target.value))}
                  aria-label="拖动对比两个画风"
                  aria-valuetext={`分割线位于 ${sliderPosition}%，左侧为 ${left.subCategory}，右侧为 ${right.subCategory}`}
                  className="h-1.5 w-full cursor-ew-resize accent-light-primary"
                />
              </label>
            </div>
          )}

          <div className="mt-gutter-lg grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <StyleSpecCard style={left} index={0} />
            <StyleSpecCard style={right} index={1} />
          </div>
        </div>
      </div>
    </div>
  );
}
