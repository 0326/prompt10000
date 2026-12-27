import { useCallback, useState } from 'react';
import { useAsset } from '../asset.js';

const MAX_AUTO_RETRIES = 2;

/**
 * 图片加载失败时自动重取（带 retry 参数绕过缓存的兜底 HTML），
 * 仍失败则交给调用方渲染手动重试。
 */
export function useRetryableImage(src: string) {
  const asset = useAsset();
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const url = asset(src);
  const current = attempt === 0 ? url : `${url}${url.includes('?') ? '&' : '?'}retry=${attempt}`;
  const onLoad = useCallback(() => setStatus('loaded'), []);
  const onError = useCallback(() => {
    if (attempt >= MAX_AUTO_RETRIES) {
      setStatus('error');
      return;
    }
    setStatus('loading');
    window.setTimeout(() => setAttempt((value) => value + 1), 300);
  }, [attempt]);
  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((value) => value + 1);
  }, []);
  return { src: current, status, onLoad, onError, retry };
}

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
