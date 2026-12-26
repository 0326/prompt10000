import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../icons.js";
import { useAsset } from "../asset.js";
import { getImageRatio } from "../../shared/image-ratios.js";
import {
  INSPIRATION_MAX_PAGE_SIZE,
  INSPIRATION_PAGE_SIZE,
  mergeInspirationItems,
  type InspirationItem,
  type InspirationPage as InspirationPageData,
} from "../../shared/inspiration.js";
import { peekScroll, rememberScroll, restoreScrollPosition } from "../scroll-memory.js";
import { trackAnalytics } from "../analytics.js";
import type { ModelKey } from "../../shared/types.js";

const BATCH_SIZE = INSPIRATION_PAGE_SIZE;
const FALLBACK_RATIO = 3 / 4;

type FeedItem = InspirationItem;

function getColumnCount(): number {
  if (typeof window === "undefined") return 3;
  if (window.innerWidth >= 1280) return 4;
  if (window.innerWidth >= 768) return 3;
  return 2;
}

function useColumnCount(): number {
  const [count, setCount] = useState(getColumnCount);

  useEffect(() => {
    const update = () => setCount(getColumnCount());
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return count;
}

function CardSkeleton() {
  const asset = useAsset();
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 flex items-center justify-center bg-light-surface-container-low"
    >
      <span className="absolute inset-0 animate-pulse bg-gradient-to-br from-black/[0.03] via-black/[0.06] to-black/[0.03]" />
      <img
        src={asset("/assets/icons/brand-loading.svg")}
        alt=""
        aria-hidden="true"
        className="brand-loading-mark relative h-10 w-10 object-contain sm:h-12 sm:w-12"
      />
    </span>
  );
}

function FeedCard({ item, onOpen }: { item: FeedItem; onOpen: () => void }) {
  const asset = useAsset();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const ratio = getImageRatio(item.image);

  return (
    <Link
      to={`/studio/${item.style.id}?subject=${item.subject}&model=${item.model}`}
      state={{ from: "/inspiration" }}
      onClick={onOpen}
      className="group relative block overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-low shadow-sm transition-shadow hover:shadow-md"
    >
      <div
        className="relative w-full overflow-hidden"
        style={
          ratio
            ? { aspectRatio: `${ratio.width} / ${ratio.height}` }
            : undefined
        }
      >
        {!loaded &&
          !failed &&
          (ratio ? (
            <CardSkeleton />
          ) : (
            <div className="relative aspect-[3/4] w-full">
              <CardSkeleton />
            </div>
          ))}
        {failed ? (
          <div className="flex aspect-[3/4] w-full items-center justify-center bg-light-surface-container-low px-3 text-center font-label type-caption text-light-on-surface-variant">
            {item.style.subCategory}
          </div>
        ) : (
          <img
            src={asset(item.image)}
            alt={`${item.style.subCategory}，${item.subject === "trae" ? "TRAE宝" : "SEED娘"}样例`}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`w-full transition-opacity duration-500 ease-out ${
              ratio ? "absolute inset-0 h-full object-cover" : "block h-auto"
            } ${loaded ? "opacity-100" : "opacity-0"}`}
          />
        )}
        <span className="absolute left-2 top-2 rounded-full bg-black/45 px-2 py-0.5 font-label type-caption leading-tight text-white backdrop-blur-sm">
          {item.style.subCategory}
        </span>
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-3 pb-2.5 pt-8 transition-opacity duration-500 ${
            loaded && !failed ? "opacity-100" : "opacity-0"
          }`}
        >
          <p className="line-clamp-2 font-title text-title-md leading-snug text-white">
            {item.style.title}
          </p>
          <p className="mt-0.5 flex items-center gap-1 font-mono type-caption tracking-wide text-white/75">
            <Icon name="bookmark" className="text-[14px]" />
            {item.style.favoriteCount}
            <span aria-hidden="true">·</span>
            {item.style.tags.slice(0, 2).join(" / ")}
          </p>
        </div>
        <span className="absolute right-2 top-2 rounded-full bg-white/85 px-2 py-0.5 font-label type-caption text-light-primary opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
          去创作台
        </span>
      </div>
    </Link>
  );
}

export function InspirationPage({ onReadPage, onSelectModel }: {
  onReadPage: (offset: number, limit: number) => Promise<InspirationPageData>;
  onSelectModel: (model: ModelKey) => void;
}) {
  const [items, setItems] = useState<InspirationItem[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const loadingRef = useRef(false);
  const hasMoreRef = useRef(true);
  const nextOffsetRef = useRef(0);
  const restoreYRef = useRef<number | null>(null);
  const initialLimitRef = useRef(BATCH_SIZE);
  const columnCount = useColumnCount();

  const loadPage = useCallback(async (limit = BATCH_SIZE) => {
    if (loadingRef.current || !hasMoreRef.current) return;
    const offset = nextOffsetRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    loadingRef.current = true;
    setLoading(true);
    setLoadError(false);

    try {
      const page = await onReadPage(offset, limit);
      if (controller.signal.aborted) return;

      const nextOffset = page.nextOffset;
      const canContinue = page.hasMore && page.items.length > 0 && nextOffset !== null && nextOffset > offset;
      nextOffsetRef.current = nextOffset ?? offset + page.items.length;
      hasMoreRef.current = canContinue;
      setItems((current) => mergeInspirationItems(current, page.items));
      setTotal(page.total);
      setHasMore(canContinue);
    } catch {
      if (!controller.signal.aborted) setLoadError(true);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        loadingRef.current = false;
        if (!controller.signal.aborted) setLoading(false);
      }
    }
  }, [onReadPage]);

  useEffect(() => {
    const saved = peekScroll("/inspiration", true);
    if (saved) {
      restoreYRef.current = saved.y;
      initialLimitRef.current = Math.min(
        INSPIRATION_MAX_PAGE_SIZE,
        Math.max(BATCH_SIZE, saved.extra ?? 0),
      );
    }
    void loadPage(initialLimitRef.current);
    return () => {
      abortRef.current?.abort();
      loadingRef.current = false;
    };
  }, [loadPage]);

  useEffect(() => {
    if (items.length === 0 || restoreYRef.current === null) return;
    const y = restoreYRef.current;
    restoreYRef.current = null;
    return restoreScrollPosition(y);
  }, [items.length]);

  useEffect(() => {
    const update = () => setShowBackTop(window.scrollY > 600);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || loading || loadError || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadPage();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadError, loadPage, loading]);

  function handleOpenStyle(item: FeedItem) {
    rememberScroll("/inspiration", items.length);
    onSelectModel(item.model);
    trackAnalytics({
      eventName: "inspiration_open",
      path: "/inspiration",
      styleId: item.style.id,
      model: item.model,
      subjectPresetId: item.subject,
      source: "inspiration",
    });
  }

  const columns = useMemo(() => {
    const buckets: { items: FeedItem[]; height: number }[] = Array.from(
      { length: columnCount },
      () => ({ items: [], height: 0 }),
    );
    for (const item of items) {
      let target = 0;
      for (let index = 1; index < buckets.length; index += 1) {
        if (buckets[index].height < buckets[target].height) target = index;
      }
      buckets[target].items.push(item);
      const ratio = getImageRatio(item.image);
      buckets[target].height += ratio
        ? ratio.height / ratio.width
        : 1 / FALLBACK_RATIO;
    }
    return buckets.map((bucket) => bucket.items);
  }, [items, columnCount]);

  return (
    <main className="mx-auto flex max-w-[1440px] flex-col gap-4 px-page-margin pt-6 pb-section">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg tracking-tight text-light-on-surface">
            灵感库
          </h1>
          <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
            海量风格灵感，一键获取专业提示词。从寻找灵感到精确表达，让你的审美，成为作品的竞争力。
          </p>
        </div>
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          {total === null ? "—" : total} 个灵感
        </span>
      </header>

      <div className="flex items-start gap-3 md:gap-4">
        {columns.map((column, columnIndex) => (
          <div
            key={columnIndex}
            className="flex min-w-0 flex-1 flex-col gap-3 md:gap-4"
          >
            {column.map((item) => (
              <FeedCard key={item.key} item={item} onOpen={() => handleOpenStyle(item)} />
            ))}
          </div>
        ))}
      </div>

      {hasMore && !loadError && <div ref={sentinelRef} aria-hidden="true" className="h-10" />}
      {loading && (
        <p role="status" className="text-center font-body text-body-sm text-light-on-surface-variant">
          正在加载灵感…
        </p>
      )}
      {loadError && !loading && (
        <button
          type="button"
          onClick={() => void loadPage()}
          className="mx-auto rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-lg text-light-primary"
        >
          加载失败，点击重试
        </button>
      )}
      {!hasMore && !loading && !loadError && (
        <p className="text-center font-body text-body-sm text-light-on-surface-variant">
          {total === null ? "已经到底了。" : `已经到底了，共 ${total} 个灵感。`}
        </p>
      )}

      {showBackTop && (
        <button
          type="button"
          aria-label="回到顶部"
          title="回到顶部"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-6 right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-light-outline-variant bg-white/95 text-light-primary shadow-lg backdrop-blur transition-transform hover:-translate-y-0.5"
        >
          <Icon name="expand_more" className="rotate-180 text-[18px]" />
        </button>
      )}
    </main>
  );
}
