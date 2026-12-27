import { BrandMark, ImageFailure } from './ImageFeedback.js';
import { useState } from 'react';
import { useAsset } from '../asset.js';
import type { StyleItem } from '../../shared/types.js';

export type StylePreviewMode = 'ip' | 'case';

export type StylePreviewVariant = 'default' | 'gallery' | 'workbench';

interface StylePreviewProps {
  style: StyleItem;
  mode?: StylePreviewMode;
  variant?: StylePreviewVariant;
  className?: string;
}

function BrandPending({ label, overlay = false }: { label: string; overlay?: boolean }) {
  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-light-surface-container-low ${
        overlay ? 'absolute inset-0 z-0' : ''
      }`}
    >
      <BrandMark loading={overlay} />
      <span className="font-label type-caption text-light-on-surface-variant">{label}</span>
    </div>
  );
}

export function StylePreview(props: StylePreviewProps) {
  const image = props.mode === 'case' ? props.style.caseImage : props.style.modelImages?.gpt?.other ?? props.style.ipImage;
  return <PreviewContent key={image} {...props} />;
}

function PreviewContent({
  style,
  mode = 'ip',
  variant = 'default',
  className = '',
}: StylePreviewProps) {
  const asset = useAsset();
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const image = mode === 'case' ? style.caseImage : style.modelImages?.gpt?.other ?? style.ipImage;
  const pendingLabel = mode === 'case' ? '案例待补' : '暂无样图';
  const isWorkbench = variant === 'workbench';
  const frameSize = isWorkbench ? 'min-h-[320px]' : 'h-full';

  if (image && status === 'error') {
    return (
      <div className={`relative ${frameSize} w-full overflow-hidden ${className}`}>
        <ImageFailure onRetry={() => setStatus('loading')} />
      </div>
    );
  }

  if (image) {
    return (
      <div className={`relative ${frameSize} w-full overflow-hidden bg-light-surface-container-low ${className}`}>
        {status === 'loading' && <BrandPending label="样图加载中" overlay />}
        {status === 'loaded' && !isWorkbench && style.modelImages?.gpt?.other && style.defaultAspectRatio === '4:3' && (
          <img alt="" aria-hidden="true" src={asset(image)}
            className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-xl" />
        )}
        <img
          src={asset(image)}
          alt={`${style.subCategory} · ${mode === 'case' ? style.caseTitle : style.title}`}
          loading="lazy"
          decoding="async"
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={`relative w-full transition-all duration-mode-switch ${
            isWorkbench ? 'block h-auto object-contain' : style.modelImages?.gpt?.other ? 'h-full object-contain' : 'h-full object-cover group-hover:scale-[1.03]'
          } ${status === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
    );
  }

  if (variant === 'gallery') {
    return (
      <div
        role="img"
        aria-label={`${style.subCategory}，${pendingLabel}，品牌 Logo 占位`}
        className={`relative h-full w-full overflow-hidden bg-light-surface-container-low ${className}`}
      >
        <BrandPending label={pendingLabel} />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={`${style.subCategory}，${pendingLabel}，画风占位卡`}
      className={`relative ${frameSize} w-full overflow-hidden bg-light-surface-container-low ${className}`}
    >
      <div className="absolute inset-0 flex flex-col">
        <div className="flex h-[42%] shrink-0 items-center justify-center border-b border-light-outline-variant bg-white/70">
          <BrandMark />
        </div>
        <div className="relative flex flex-1 flex-col justify-between overflow-hidden p-gutter-md">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(20,22,28,1) 1px, transparent 1px), linear-gradient(90deg, rgba(20,22,28,1) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="relative flex items-center justify-between font-mono type-caption tracking-[0.14em] text-light-on-surface-variant">
            <span>STYLE SAMPLE</span>
            <span>{style.assetStatus === 'draft' ? 'DRAFT' : '5.0 VERIFIED'}</span>
          </div>
          <div className="relative">
            <p className="font-mono type-caption tracking-wide text-light-primary">
              {style.kernel.colorPalette}
            </p>
            <p className="mt-gutter-sm font-title text-title-md leading-snug text-light-on-surface">
              {style.subCategory}
            </p>
            <p className="mt-1 line-clamp-2 font-body text-body-sm text-light-on-surface-variant">
              {style.title}
            </p>
          </div>
          <div className="relative flex items-center justify-between border-t border-light-outline-variant pt-gutter-sm font-mono type-caption tracking-[0.12em] text-light-on-surface-variant">
            <span>SEEDREAM 5.0</span>
            <span>{mode === 'case' ? 'CASE PENDING' : 'TEST PENDING'}</span>
          </div>
        </div>
      </div>
      <span className="absolute right-3 top-3 rounded-full border border-amber-gold/40 bg-white/90 px-2.5 py-1 font-label text-label-sm text-[#8A4B00] shadow-sm backdrop-blur-sm">
        {pendingLabel}
      </span>
    </div>
  );
}
