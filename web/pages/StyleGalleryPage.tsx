import { GalleryBannerCopy } from "../components/GalleryBannerCopy.js";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "../icons.js";
import { copyText, promptManualCopy } from "../clipboard.js";
import { Link } from "react-router-dom";
import {
  compilePrompt,
  matchesGallery,
  styleSubjectImage,
  DEFAULT_SUBJECT_PRESET_ID,
  getEnabledSubjectPreset,
  isSubjectPresetEnabled,
  resolveStyleSubjectId,
  sortStyleItems,
  SUBJECT_FILTER_ALL,
  SUBJECT_PRESETS,
  withSubjectPreviewImage,
  withModelPreviewImage,
} from "../../shared/catalog.js";
import type { SubjectFilterId } from "../../shared/catalog.js";
import type { RecipeInput } from "../../shared/schema.js";
import { useContent } from "../content.js";
import type {
  CompilePromptInput,
  ImageModelTarget,
  StyleCategoryId,
  StyleItem,
  StyleSortMode,
  SubjectPresetId,
} from "../../shared/types.js";
import {
  createRecipeInput,
  type GenerationRequest,
  type CopyGenerationResult,
} from "../generation.js";
import {
  ModelSwitcher,
  type ImageModelSelection,
} from "../components/ModelSwitcher.js";
import { getModelBannerStyle } from "../model-branding.js";
import { StylePreview } from "../components/StylePreview.js";
import { peekScroll, rememberScroll, restoreScrollPosition } from "../scroll-memory.js";
import {
  StyleCompareModal,
  type StyleCompareMode,
} from "../components/StyleCompareModal.js";
import { trackAnalytics } from "../analytics.js";

export function useGalleryFilters() {
  const [selectedCategory, setSelectedCategory] = useState<
    StyleCategoryId | "all"
  >("all");
  const [selectedSubCategory, setSelectedSubCategory] = useState("all");
  const [sortMode, setSortMode] = useState<StyleSortMode>("time");
  const [subjectFilter, setSubjectFilter] =
    useState<SubjectFilterId>(SUBJECT_FILTER_ALL);
  return {
    selectedCategory, setSelectedCategory, selectedSubCategory, setSelectedSubCategory,
    sortMode, setSortMode, subjectFilter, setSubjectFilter,
  };
}

interface StyleGalleryPageProps {
  filters: ReturnType<typeof useGalleryFilters>;
  searchQuery: string;
  selection: ImageModelSelection;
  canSendToTrae: boolean;
  isStyleSaved: (styleId: string, target: ImageModelTarget) => boolean;
  onSaveRecipe: (recipe: RecipeInput) => Promise<void>;
  onCopyToTrae: (request: GenerationRequest) => Promise<CopyGenerationResult>;
}

const CATEGORY_SHORT_LABELS: Record<string, string> = {
  "graphic-print": "平面",
  "illustration-handcraft": "手绘",
  "anime-acg": "动漫",
  "3d-toy-material": "3D",
  "photography-realistic": "摄影",
};

export function StyleGalleryPage({
  filters,
  searchQuery,
  selection,
  canSendToTrae,
  isStyleSaved,
  onSaveRecipe,
  onCopyToTrae,
}: StyleGalleryPageProps) {
  const { content } = useContent();
  const target = selection.version.target;
  const usesTrae = target.model === "seedream";
  const categories = content.categories;


  useEffect(() => {
    const saved = peekScroll("/", true);
    if (!saved) return;
    return restoreScrollPosition(saved.y);
  }, []);

  function handleOpenStudio() {
    rememberScroll("/");
  }
  const {
    selectedCategory, setSelectedCategory, selectedSubCategory, setSelectedSubCategory,
    sortMode, setSortMode, subjectFilter: savedSubject, setSubjectFilter,
  } = filters;
  const flare = selection.version.id === "gpt-image-2.6-flare";
  const subjectFilter = !flare && savedSubject === "other" ? SUBJECT_FILTER_ALL : savedSubject;
  const styles = useMemo(() => content.styles.filter((item) => {
    if (!matchesGallery(item, selection.version.id, subjectFilter)) return false;
    if (!flare) return true;
    const id = resolveStyleSubjectId(item, "gpt", subjectFilter);
    return Boolean(styleSubjectImage(item, "gpt", id));
  }), [content.styles, selection.version.id, subjectFilter, flare]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareMode, setCompareMode] = useState<StyleCompareMode | null>(null);
  const [sendState, setSendState] = useState<{
    key: string;
    status: "sending" | CopyGenerationResult;
  } | null>(null);
  const [saveState, setSaveState] = useState<{
    key: string;
    status: "saving" | "failed";
  } | null>(null);

  const categoryCounts = useMemo(
    () =>
      categories.reduce<Record<string, number>>((counts, category) => {
        counts[category.id] = styles.filter(
          (item) => item.category === category.id,
        ).length;
        return counts;
      }, {}),
    [categories, styles],
  );

  const selectedCategoryLabel = categories.find(
    (category) => category.id === selectedCategory,
  )?.label;

  const subCategoryOptions = useMemo(
    () =>
      selectedCategory === "all"
        ? []
        : styles.filter((item) => item.category === selectedCategory),
    [selectedCategory, styles],
  );

  const compareStyles = useMemo(
    () =>
      compareIds
        .map((id) => styles.find((item) => item.id === id))
        .filter((item): item is StyleItem => Boolean(item)),
    [compareIds, styles],
  );

  const sortedStyles = useMemo(
    () => sortStyleItems(styles, sortMode),
    [styles, sortMode],
  );

  const totalFavorites = useMemo(
    () => styles.reduce((sum, item) => sum + item.favoriteCount, 0),
    [styles],
  );

  const filteredStyles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sortedStyles.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory)
        return false;
      if (
        selectedCategory !== "all" &&
        selectedSubCategory !== "all" &&
        item.subCategory !== selectedSubCategory
      ) {
        return false;
      }
      if (!query) return true;

      const categoryLabel = categories.find(
        (category) => category.id === item.category,
      )?.label;
      return [
        categoryLabel ?? "",
        item.subCategory,
        item.title,
        item.caseTitle,
        ...item.tags,
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [
    sortedStyles,
    categories,
    searchQuery,
    selectedCategory,
    selectedSubCategory,
  ]);

  function handleCategorySelect(category: StyleCategoryId | "all") {
    setSelectedCategory(category);
    setSelectedSubCategory("all");
  }

  function handleResetFilters() {
    setSelectedCategory("all");
    setSelectedSubCategory("all");
  }

  const imageModel = target.model === "seedream" ? undefined : target.model;
  const subjectOptions: { id: SubjectFilterId; label: string }[] = [
    { id: SUBJECT_FILTER_ALL, label: "全部" },
    ...SUBJECT_PRESETS.filter((item) => isSubjectPresetEnabled(item.id)).map((item) => ({
      id: item.id as SubjectFilterId,
      label: item.id === "seed" ? "SEED娘" : "TRAE宝",
    })),
  ];

  if (flare) subjectOptions.push({ id: "other", label: "其他" });

  function subjectFor(item: StyleItem): SubjectPresetId {
    return resolveStyleSubjectId(item, imageModel, subjectFilter);
  }

  function previewFor(item: StyleItem, subjectId: SubjectPresetId): StyleItem {
    return imageModel
      ? withModelPreviewImage(item, imageModel, subjectId)
      : withSubjectPreviewImage(item, subjectId);
  }

  function handleSubjectSelect(subjectId: SubjectFilterId) {
    setSubjectFilter(subjectId);
    handleResetFilters();
    setCompareIds([]);
    trackAnalytics({
      eventName: "subject_select",
      path: "/",
      subjectPresetId: subjectId,
      source: "gallery",
    });
  }

  function cardActionKey(item: StyleItem, subjectId: SubjectPresetId) {
    return `${item.id}/${subjectId}/${target.model}/${selection.version.id}`;
  }

  function promptInputFor(item: StyleItem, subjectId: SubjectPresetId): CompilePromptInput {
    const preset =
      getEnabledSubjectPreset(subjectId) ??
      getEnabledSubjectPreset(DEFAULT_SUBJECT_PRESET_ID)!;
    return {
      style: item,
      mode: "poster",
      ...target,
      subjectPresetId: subjectId,
      action: subjectId === "other" ? item.kernel.actionAndExpression : undefined,
      scene: subjectId === "other" ? item.kernel.sceneAndProps : undefined,
      subject: subjectId === "other" ? item.defaultSubject : preset.prompt,
      typography: item.defaultTypo,
      aspectRatio: item.defaultAspectRatio,
    };
  }

  async function handleCopy(item: StyleItem, subjectId: SubjectPresetId) {
    if (sendState?.status === "sending") return;
    const key = cardActionKey(item, subjectId);
    setSendState({ key, status: "sending" });
    let status: CopyGenerationResult;
    if (target.model === "seedream") {
      status = await onCopyToTrae({
        styleId: item.id,
        subjectPresetId: subjectId,
        seedreamVersion: target.seedreamVersion,
      });
    } else {
      const { full } = compilePrompt(promptInputFor(item, subjectId));
      status = (await copyText(full)) ? "copied" : "failed";
      if (status === "failed") promptManualCopy(full);
    }
    trackAnalytics({
      eventName: "prompt_copy",
      path: "/",
      styleId: item.id,
      model: target.model,
      subjectPresetId: subjectId,
      source: "gallery",
      result: status,
    });
    const completed = { key, status };
    setSendState(completed);
    window.setTimeout(() => {
      setSendState((current) => (current === completed ? null : current));
    }, 2200);
  }

  async function handleSave(item: StyleItem, subjectId: SubjectPresetId) {
    if (isStyleSaved(item.id, target) || saveState?.status === "saving") return;
    const key = cardActionKey(item, subjectId);
    setSaveState({ key, status: "saving" });
    try {
      const input = promptInputFor(item, subjectId);
      await onSaveRecipe(createRecipeInput(input, compilePrompt(input)));
      setSaveState(null);
    } catch {
      const failed = { key, status: "failed" as const };
      setSaveState(failed);
      window.setTimeout(() => {
        setSaveState((current) => (current === failed ? null : current));
      }, 2400);
    }
  }

  function handleToggleCompare(item: StyleItem) {
    setCompareIds((current) => {
      if (current.includes(item.id)) {
        return current.filter((id) => id !== item.id);
      }
      return [...current, item.id].slice(-2);
    });
  }

  const hasActiveFilters =
    selectedCategory !== "all" || selectedSubCategory !== "all";

  return (
    <main className="max-w-[1440px] mx-auto px-page-margin pt-4 pb-section flex flex-col gap-3">
      <section
        className="relative mx-1 my-1 rounded-lg border px-4 py-3.5 shadow-sm md:mx-2 md:px-6 md:py-4"
        style={getModelBannerStyle(selection.family.model)}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-lg"
          style={{
            backgroundImage:
              "linear-gradient(var(--banner-grid) 1px, transparent 1px), linear-gradient(90deg, var(--banner-grid) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
            maskImage: "linear-gradient(90deg, transparent 18%, #000)",
          }}
        />
        <div className="relative flex flex-col gap-3.5 md:flex-row md:items-center md:justify-between md:gap-8">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <ModelSwitcher selection={{ ...selection, onSelect(model, version) {
                handleResetFilters();
                setCompareIds([]);
                if (savedSubject === "other") setSubjectFilter("all");
                selection.onSelect(model, version);
              } }} tone="banner" />
              {target.model === "gpt" && selection.family.versions.length > 1 && (
                <select
                  aria-label="GPT Image 版本"
                  className="rounded border border-light-outline-variant bg-white px-2 py-1 type-caption"
                  value={selection.version.id}
                  onChange={(e) => {
                    handleResetFilters();
                    setCompareIds([]);
                    if (savedSubject === "other") setSubjectFilter("all");
                    selection.onSelect("gpt", e.target.value);
                  }}
                >
                  {selection.family.versions.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
                </select>
              )}
              <span className="font-mono type-caption tracking-wide text-[color:var(--banner-muted)]">
                专属优化审美配方
              </span>
            </div>
            <GalleryBannerCopy
              model={selection.family.label}
              usesTrae={usesTrae}
            />
          </div>
          <div className="shrink-0">
            <p className="mb-1 font-label type-caption tracking-wide text-[color:var(--banner-muted)]">
              选择主体
            </p>
            <div
              role="group"
              aria-label="选择主体"
              className="inline-flex rounded-md border border-[color:var(--banner-border)] bg-white/60 p-1"
            >
              {subjectOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={subjectFilter === option.id}
                  onClick={() => handleSubjectSelect(option.id)}
                  className={`rounded px-3 py-1.5 font-label type-label transition-colors duration-state-change ${
                    subjectFilter === option.id
                      ? "bg-[var(--banner-accent)] text-white"
                      : "text-[color:var(--banner-muted)] hover:bg-white/80"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Filter Bar with Inline Result Count */}
      <section
        aria-label="多维筛选栏"
        className="sticky top-16 z-30 -mx-page-margin border-b border-light-outline-variant bg-white/95 px-page-margin pt-1.5 backdrop-blur-md"
      >
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div
            className="flex flex-wrap items-center gap-gutter-md"
            role="tablist"
            aria-label="一级画风分类"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === "all"}
              onClick={() => handleCategorySelect("all")}
              className={`inline-flex items-center gap-1.5 border-b-2 pt-1 pb-2 whitespace-nowrap transition-colors duration-state-change ${
                selectedCategory === "all"
                  ? "border-light-on-surface text-light-on-surface font-medium"
                  : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              <span className="font-body text-body-md">全部</span>
              <span className="font-mono text-mono-sm opacity-60">
                {styles.length}
              </span>
            </button>

            {categories.filter(category => categoryCounts[category.id] || category.id === selectedCategory).map((category) => {
              const active = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleCategorySelect(category.id)}
                  className={`inline-flex items-center gap-1.5 border-b-2 pt-1 pb-2 whitespace-nowrap transition-colors duration-state-change ${
                    active
                      ? "border-light-on-surface text-light-on-surface font-medium"
                      : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
                  }`}
                >
                  <span className="font-body text-body-md">
                    {category.label}
                  </span>
                  <span className="font-mono text-mono-sm opacity-60">
                    {categoryCounts[category.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 pb-2">
            <div className="flex items-center gap-2">
              <div
                role="group"
                aria-label="画风排序方式"
                className="inline-flex items-center rounded-full border border-light-outline-variant bg-light-surface-container-low px-1 py-0.5 font-label text-label-sm"
              >
                <button
                  type="button"
                  aria-pressed={sortMode === "time"}
                  onClick={() => setSortMode("time")}
                  className={`rounded-full px-3 py-1 transition-colors duration-state-change ${
                    sortMode === "time"
                      ? "bg-white font-medium text-light-primary shadow-sm"
                      : "text-light-on-surface-variant hover:text-light-on-surface"
                  }`}
                >
                  按时间
                </button>
                <span
                  aria-hidden="true"
                  className="px-0.5 text-light-outline-variant"
                >
                  |
                </span>
                <button
                  type="button"
                  aria-pressed={sortMode === "favorites"}
                  onClick={() => setSortMode("favorites")}
                  className={`rounded-full px-3 py-1 transition-colors duration-state-change ${
                    sortMode === "favorites"
                      ? "bg-white font-medium text-light-primary shadow-sm"
                      : "text-light-on-surface-variant hover:text-light-on-surface"
                  }`}
                >
                  按收藏
                </button>
              </div>

              {sortMode === "favorites" && totalFavorites === 0 && (
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  暂无收藏，暂按时间排列
                </span>
              )}
            </div>

            {(searchQuery || hasActiveFilters) && (
              <button
                type="button"
                onClick={() => { handleResetFilters(); if (!styles.length) setSubjectFilter("all"); }}
                className="font-label text-label-sm text-light-primary hover:underline"
              >
                重置
              </button>
            )}
          </div>
        </div>

        <div
          aria-hidden={selectedCategory === "all"}
          className={`grid transition-all duration-state-change ${
            selectedCategory === "all"
              ? "grid-rows-[0fr] opacity-0"
              : "grid-rows-[1fr] opacity-100"
          }`}
        >
          <div className="overflow-hidden">
            {selectedCategory !== "all" && selectedCategoryLabel && (
              <div
                aria-label="二级小类筛选"
                className="flex flex-wrap items-center gap-1.5 border-t border-light-outline-variant py-gutter-sm"
              >
                <button
                  type="button"
                  aria-pressed={selectedSubCategory === "all"}
                  onClick={() => setSelectedSubCategory("all")}
                  className={`rounded-full border px-3 py-1 font-label text-label-sm transition-colors duration-state-change ${
                    selectedSubCategory === "all"
                      ? "border-light-primary/25 bg-light-primary-container text-light-primary font-medium"
                      : "border-light-outline-variant bg-white text-light-on-surface-variant hover:border-light-primary/40 hover:text-light-primary"
                  }`}
                >
                  全部{selectedCategoryLabel}
                </button>
                {subCategoryOptions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selectedSubCategory === item.subCategory}
                    onClick={() => setSelectedSubCategory(item.subCategory)}
                    className={`rounded-full border px-3 py-1 font-label text-label-sm transition-colors duration-state-change ${
                      selectedSubCategory === item.subCategory
                        ? "border-light-primary/25 bg-light-primary-container text-light-primary font-medium"
                        : "border-light-outline-variant bg-white text-light-on-surface-variant hover:border-light-primary/40 hover:text-light-primary"
                    }`}
                  >
                    {item.subCategory}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {filteredStyles.length === 0 ? (
        <div className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <Icon className="text-[30px] text-light-outline" name="search_off" />
          <p className="font-title text-title-md text-light-on-surface">
            {styles.length ? "未找到匹配的画风或提示词模板" : "当前模型暂无该主体样图"}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {styles.length ? "尝试切换分类或清空顶部搜索关键词" : "请切换模型，或选择全部主体"}
          </p>
          <button
            type="button"
            onClick={() => { handleResetFilters(); if (!styles.length) setSubjectFilter("all"); }}
            className="mt-2 rounded bg-light-primary px-gutter-md py-1.5 font-label text-label-sm text-light-on-primary"
          >
            重置筛选条件
          </button>
        </div>
      ) : (
        <section
          aria-label="画风与提示词卡片网格"
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-5 items-start"
        >
          {filteredStyles.map((item) => {
            const displayTitle = item.title;
            const cardSubjectId = subjectFor(item);
            const isCompared = compareIds.includes(item.id);
            const isSaved = isStyleSaved(item.id, target);
            const actionKey = cardActionKey(item, cardSubjectId);
            const itemSaveState =
              saveState?.key === actionKey ? saveState.status : null;
            const saveLabel = isSaved
              ? "已收藏"
              : itemSaveState === "saving"
                ? "收藏中…"
                : itemSaveState === "failed"
                  ? "收藏失败，请重试"
                  : "收藏";
            const itemSendState =
              sendState?.key === actionKey ? sendState.status : null;
            let copyActionLabel = usesTrae
              ? canSendToTrae
                ? "复制到 TRAE"
                : "复制出图指令"
              : "复制提示词";
            if (itemSendState === "copied")
              copyActionLabel = usesTrae ? "已复制，去 TRAE 粘贴" : "已复制";
            if (itemSendState === "failed")
              copyActionLabel = "复制失败，请重试";
            const ratioShort = item.defaultAspectRatio.split(" ")[0];
            const categoryLabel =
              CATEGORY_SHORT_LABELS[item.category] ??
              categories.find((category) => category.id === item.category)?.label ??
              item.category;

            const studioPath = `/studio/${item.id}?subject=${cardSubjectId}${cardSubjectId === "other" ? "&model=gpt&version=gpt-image-2.6-flare" : ""}`;

            return (
              <article key={item.id} className="group flex flex-col">
                <div
                  className={`relative aspect-[3/4] overflow-hidden rounded-md bg-light-surface-container-low transition-shadow duration-state-change ${
                    isCompared
                      ? "ring-2 ring-light-primary ring-offset-2 ring-offset-light-surface"
                      : "ring-1 ring-black/[0.06]"
                  }`}
                >
                  <StylePreview
                    key={`${cardSubjectId}-${selection.family.model}`}
                    style={previewFor(item, cardSubjectId)}
                    variant="gallery"
                  />
                  <Link
                    to={studioPath}
                    state={{ from: "/" }}
                    onClick={handleOpenStudio}
                    aria-label={`进入 ${displayTitle} 创作台`}
                    className="absolute inset-0"
                  />

                  {/* 常驻信息：分类 · 小类 · 比例 */}
                  <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex h-6 max-w-[calc(100%-5.25rem)] items-center">
                    <span className="inline-flex h-6 max-w-full items-center gap-1.5 rounded-sm bg-ink-black/55 px-2 py-0 type-caption leading-none text-white/95 backdrop-blur-md">
                      <span className="shrink-0">{categoryLabel}</span>
                      <span
                        className="h-2.5 w-px shrink-0 bg-white/30"
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.subCategory}</span>
                      <span
                        className="h-2.5 w-px shrink-0 bg-white/30"
                        aria-hidden="true"
                      />
                      <span className="shrink-0 font-mono tabular-nums text-white/80">
                        {sortMode === "favorites" ? `${item.favoriteCount} 收藏` : ratioShort}
                      </span>
                    </span>
                  </div>

                  {/* 常驻主操作：收藏 */}
                  <button
                    type="button"
                    aria-label={`${saveLabel}：${item.subCategory}`}
                    aria-pressed={isSaved}
                    title={saveLabel}
                    disabled={isSaved || itemSaveState === "saving"}
                    onClick={() => {
                      void handleSave(item, cardSubjectId);
                    }}
                    className={`absolute right-2.5 top-2.5 z-20 inline-flex h-6 w-6 items-center justify-center rounded-sm border backdrop-blur-md transition-colors disabled:cursor-default ${
                      isSaved
                        ? "border-light-primary bg-light-primary text-light-on-primary"
                        : itemSaveState === "failed"
                          ? "border-red-300 bg-ink-black/60 text-red-200"
                          : "border-white/20 bg-ink-black/55 text-white/95 hover:border-light-primary hover:bg-light-primary"
                    }`}
                  >
                    <Icon
                      className="text-[14px]"
                      name={isSaved ? "bookmark_filled" : "bookmark"}
                    />
                  </button>

                  {/* 悬停操作：对比（次）+ 复制（主） */}
                  <div
                    className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center gap-1.5 bg-gradient-to-t from-ink-black/70 via-ink-black/30 to-transparent p-2.5 pt-8 opacity-0 transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 ${usesTrae ? "" : "[@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100"}`}
                  >
                    <button
                      type="button"
                      aria-pressed={isCompared}
                      aria-label={
                        isCompared
                          ? `取消对比 ${item.subCategory}`
                          : `加入对比 ${item.subCategory}`
                      }
                      title={isCompared ? "取消对比" : "加入对比"}
                      onClick={() => handleToggleCompare(item)}
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border backdrop-blur-md transition-colors ${
                        isCompared
                          ? "border-light-primary bg-light-primary text-light-on-primary"
                          : "border-white/20 bg-ink-black/60 text-white hover:border-light-primary hover:bg-light-primary"
                      }`}
                    >
                      <Icon
                        className="text-[14px]"
                        name={isCompared ? "check" : "add"}
                      />
                    </button>
                    <button
                      type="button"
                      aria-label={`${copyActionLabel}：${item.subCategory}`}
                      title={copyActionLabel}
                      disabled={sendState?.status === "sending"}
                      onClick={() => {
                        void handleCopy(item, cardSubjectId);
                      }}
                      className="inline-flex h-8 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-sm border border-white/20 bg-ink-black/60 px-3 font-label type-label text-white backdrop-blur-md transition-colors hover:border-light-primary hover:bg-light-primary disabled:opacity-60"
                    >
                      <Icon
                        className="shrink-0 text-[14px]"
                        name={
                          itemSendState === "copied"
                            ? "check"
                            : usesTrae
                              ? "arrow_forward"
                              : "content_copy"
                        }
                      />
                      <span className="truncate">{copyActionLabel}</span>
                    </button>
                  </div>
                </div>

                <div className="mt-2 px-0.5">
                  <Link
                    to={studioPath}
                    state={{ from: "/" }}
                    onClick={handleOpenStudio}
                    title={displayTitle}
                    className="block min-w-0 truncate font-body type-label font-medium text-light-on-surface transition-colors duration-state-change hover:text-light-primary"
                  >
                    {displayTitle}
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {compareIds.length > 0 && (
        <aside
          aria-label="画风对比"
          className="fixed right-3 z-40 w-36 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest/95 p-3 shadow-[0_12px_40px_rgba(20,22,28,0.18)] backdrop-blur-md sm:right-6 sm:w-40"
          style={{ top: "50%", transform: "translateY(-50%)" }}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-light-on-surface">
              画风对比
              <span className="ml-1.5 font-mono text-mono-sm text-light-on-surface-variant">
                {compareStyles.length}/2
              </span>
            </span>
            <button
              type="button"
              aria-label="清空对比画风"
              title="清空对比"
              onClick={() => setCompareIds([])}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary"
            >
              <Icon className="text-[16px]" name="close" />
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {[0, 1].map((index) => {
              const style = compareStyles[index];
              if (!style) {
                return (
                  <div
                    key={`empty-${index}`}
                    className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant"
                  >
                    <Icon className="text-[18px]" name="add" />
                    <span className="font-body type-caption">
                      选择画风 {index + 1}
                    </span>
                  </div>
                );
              }

              return (
                <div
                  key={style.id}
                  className="relative aspect-[4/3] overflow-hidden rounded-md border border-light-primary bg-light-surface-container-low"
                >
                  <StylePreview
                    key={`${subjectFor(style)}-${selection.family.model}-${style.id}`}
                    style={previewFor(style, subjectFor(style))}
                    variant="gallery"
                  />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-ink-black/65 px-2 py-1 type-caption text-white">
                    {index === 0 ? "A" : "B"} · {style.subCategory}
                  </span>
                  <button
                    type="button"
                    aria-label={`取消对比 ${style.subCategory}`}
                    title="取消对比"
                    onClick={() => handleToggleCompare(style)}
                    className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink-black/60 text-white backdrop-blur-sm hover:bg-light-primary"
                  >
                    <Icon className="text-[14px]" name="close" />
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={compareStyles.length !== 2}
            onClick={() => {
              trackAnalytics({
                eventName: "style_compare",
                path: "/",
                styleId: compareStyles[0]?.id,
                relatedStyleId: compareStyles[1]?.id,
                model: target.model,
                subjectPresetId: subjectFor(compareStyles[0]!),
                source: "gallery",
              });
              setCompareMode("side-by-side");
            }}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded bg-light-primary px-3 py-2 font-label text-label-sm text-light-on-primary transition-opacity duration-state-change hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            开始对比
          </button>
          <p role="status" aria-live="polite" className="sr-only">
            已选择 {compareStyles.length} 个画风，最多选择 2 个。
          </p>
        </aside>
      )}

      {compareMode && compareStyles.length === 2 && (
        <StyleCompareModal
          styles={[
            previewFor(compareStyles[0]!, subjectFor(compareStyles[0]!)),
            previewFor(compareStyles[1]!, subjectFor(compareStyles[1]!)),
          ]}
          previewMode="ip"
          initialMode={compareMode}
          onClose={() => setCompareMode(null)}
        />
      )}
    </main>
  );
}
