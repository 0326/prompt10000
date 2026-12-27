import { useAsset } from '../asset.js';

export function BrandMark({ loading = false }: { loading?: boolean }) {
  const asset = useAsset();
  return (
    <img
      src={asset('/assets/icons/brand-loading.svg')}
      alt=""
      aria-hidden="true"
      className={`h-10 w-10 object-contain sm:h-12 sm:w-12 ${loading ? 'brand-loading-mark' : 'opacity-75'}`}
    />
  );
}

export function ImageFailure({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-light-surface-container-low type-caption text-light-on-surface-variant">
      <BrandMark />
      <span>图片加载失败</span>
      <button
        type="button"
        className="relative z-10 rounded-full border border-light-primary/25 bg-white px-3 py-1.5 text-light-primary hover:bg-light-primary-container"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={onRetry}
      >
        点击重试
      </button>
    </div>
  );
}
